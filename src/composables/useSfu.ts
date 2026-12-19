import { ref } from 'vue'
import { connectApi } from '@/api/modules/connect'

export interface RemoteTrack {
  userId: string
  name: string
  role: string
  stream: MediaStream
}

/**
 * Debate/conference media over Cloudflare Realtime SFU (the cheapest route:
 * publish is free, only spectator egress is metered). One publish peer per
 * panelist, one subscribe peer per watched publisher.
 */
export function useSfu(roomId: string) {
  const publishing = ref(false)
  const localStream = ref<MediaStream | null>(null)
  const remotes = ref<RemoteTrack[]>([])
  const muted = ref(false)
  let publishPc: RTCPeerConnection | null = null
  let publishSessionId: string | null = null
  const subscribePcs = new Map<string, { pc: RTCPeerConnection; sessionId: string }>()

  async function publish(): Promise<void> {
    if (publishing.value) return
    const stream = await navigator.mediaDevices.getUserMedia({
      audio: { echoCancellation: true, noiseSuppression: true },
      video: { width: { ideal: 640 }, height: { ideal: 480 } },
    })
    localStream.value = stream
    const { sessionId } = await connectApi.sfuSession(roomId, 'publish')
    publishSessionId = sessionId
    publishPc = new RTCPeerConnection()
    for (const track of stream.getTracks()) publishPc.addTrack(track, stream)
    publishPc.onnegotiationneeded = async () => {
      if (!publishPc || !publishSessionId) return
      try {
        const offer = await publishPc.createOffer()
        await publishPc.setLocalDescription(offer)
        const res = await connectApi.sfuRenegotiate(roomId, {
          sessionId: publishSessionId,
          sdp: offer.sdp ?? '',
        })
        if (res.answerSdp) await publishPc.setRemoteDescription({ type: 'answer', sdp: res.answerSdp })
      } catch {
        /* renegotiation failed; keep last good state */
      }
    }
    const offer = await publishPc.createOffer({ offerToReceiveAudio: false, offerToReceiveVideo: false })
    await publishPc.setLocalDescription(offer)
    const res = await connectApi.sfuPublish(roomId, { sessionId, sdp: offer.sdp ?? '' })
    await publishPc.setRemoteDescription({ type: 'answer', sdp: res.answerSdp })
    publishing.value = true
  }

  async function subscribe(publisher: { userId: string; name: string; role: string; sessionId: string }): Promise<void> {
    if (subscribePcs.has(publisher.userId)) return
    const { sessionId } = await connectApi.sfuSession(roomId, 'subscribe')
    const pc = new RTCPeerConnection()
    subscribePcs.set(publisher.userId, { pc, sessionId })
    pc.ontrack = (e) => {
      const [stream] = e.streams
      if (!stream) return
      const existing = remotes.value.find((r) => r.userId === publisher.userId)
      if (existing) existing.stream = stream
      else remotes.value.push({ userId: publisher.userId, name: publisher.name, role: publisher.role, stream })
    }
    pc.addTransceiver('audio', { direction: 'recvonly' })
    pc.addTransceiver('video', { direction: 'recvonly' })
    const offer = await pc.createOffer()
    await pc.setLocalDescription(offer)
    const res = await connectApi.sfuSubscribe(roomId, {
      sessionId,
      sdp: offer.sdp ?? '',
      publisherSessionId: publisher.sessionId,
      publisherUserId: publisher.userId,
    })
    await pc.setRemoteDescription({ type: 'answer', sdp: res.answerSdp })
  }

  function setMuted(value: boolean) {
    muted.value = value
    for (const track of localStream.value?.getAudioTracks() ?? []) track.enabled = !value
  }

  async function stopPublishing() {
    if (publishSessionId) {
      await connectApi.sfuClose(roomId, { sessionId: publishSessionId }).catch(() => {})
    }
    try {
      publishPc?.close()
    } catch {
      /* ignore */
    }
    publishPc = null
    publishSessionId = null
    for (const track of localStream.value?.getTracks() ?? []) track.stop()
    localStream.value = null
    publishing.value = false
  }

  async function close() {
    await stopPublishing()
    for (const [userId, entry] of subscribePcs) {
      try {
        entry.pc.close()
      } catch {
        /* ignore */
      }
      await connectApi.sfuClose(roomId, { sessionId: entry.sessionId }).catch(() => {})
      void userId
    }
    subscribePcs.clear()
    remotes.value = []
  }

  return { publishing, localStream, remotes, muted, publish, subscribe, setMuted, stopPublishing, close }
}
