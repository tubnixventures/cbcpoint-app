import { ref } from 'vue'
import { callsApi } from '@/api/modules/connect'

export interface PeerEvents {
  onSignal: (payload: Record<string, unknown>) => void
  onRemoteStream: (stream: MediaStream) => void
  onEnded: () => void
}

/**
 * P2P WebRTC call client. Media flows directly between the two devices (TURN
 * relay only when NATs demand it); only SDP/ICE trickle through CallSignalDO.
 */
export function usePeerCall() {
  const localStream = ref<MediaStream | null>(null)
  const remoteStream = ref<MediaStream | null>(null)
  const muted = ref(false)
  const videoOff = ref(false)
  let pc: RTCPeerConnection | null = null
  let events: PeerEvents | null = null
  let iceServers: RTCIceServer[] = [{ urls: ['stun:stun.cloudflare.com:3478'] }]

  async function ensureIce() {
    try {
      const res = await callsApi.ice()
      if (res.iceServers?.length) iceServers = res.iceServers
    } catch {
      /* STUN fallback stays */
    }
  }

  async function openLocal(kind: 'voice' | 'video'): Promise<MediaStream> {
    const stream = await navigator.mediaDevices.getUserMedia({
      audio: { echoCancellation: true, noiseSuppression: true },
      video: kind === 'video' ? { width: { ideal: 640 }, height: { ideal: 480 } } : false,
    })
    localStream.value = stream
    videoOff.value = kind !== 'video'
    return stream
  }

  function buildPeer(remoteUserId: string, ev: PeerEvents, kind: 'voice' | 'video') {
    closePeer(false)
    events = ev
    pc = new RTCPeerConnection({ iceServers })
    pc.ontrack = (e) => {
      const [stream] = e.streams
      if (stream) {
        remoteStream.value = stream
        ev.onRemoteStream(stream)
      }
    }
    pc.onicecandidate = (e) => {
      if (e.candidate) {
        ev.onSignal({ kind: 'ice', to: remoteUserId, candidate: e.candidate.toJSON(), callKind: kind })
      }
    }
    pc.onconnectionstatechange = () => {
      if (pc?.connectionState === 'failed' || pc?.connectionState === 'closed') ev.onEnded()
    }
    const local = localStream.value
    if (local) {
      for (const track of local.getTracks()) pc.addTrack(track, local)
    }
    return pc
  }

  /** Caller side: create + send the offer. */
  async function startCall(remoteUserId: string, kind: 'voice' | 'video', ev: PeerEvents) {
    await ensureIce()
    await openLocal(kind)
    const peer = buildPeer(remoteUserId, ev, kind)
    const offer = await peer.createOffer({ offerToReceiveAudio: true, offerToReceiveVideo: kind === 'video' })
    await peer.setLocalDescription(offer)
    ev.onSignal({ kind: 'offer', to: remoteUserId, sdp: offer.sdp, callKind: kind })
  }

  /** Callee side: answer an offer. */
  async function answerCall(
    remoteUserId: string,
    kind: 'voice' | 'video',
    offerSdp: string,
    ev: PeerEvents,
  ) {
    await ensureIce()
    await openLocal(kind)
    const peer = buildPeer(remoteUserId, ev, kind)
    await peer.setRemoteDescription({ type: 'offer', sdp: offerSdp })
    const answer = await peer.createAnswer()
    await peer.setLocalDescription(answer)
    ev.onSignal({ kind: 'answer', to: remoteUserId, sdp: answer.sdp, callKind: kind })
  }

  async function handleSignal(payload: Record<string, unknown>) {
    if (!pc) return
    const kind = String(payload.kind ?? '')
    if (kind === 'answer' && typeof payload.sdp === 'string') {
      if (pc.signalingState === 'have-local-offer') {
        await pc.setRemoteDescription({ type: 'answer', sdp: payload.sdp })
      }
    } else if (kind === 'ice' && payload.candidate) {
      try {
        await pc.addIceCandidate(payload.candidate as RTCIceCandidateInit)
      } catch {
        /* late candidate */
      }
    }
  }

  function toggleMute(): boolean {
    muted.value = !muted.value
    for (const track of localStream.value?.getAudioTracks() ?? []) track.enabled = !muted.value
    return muted.value
  }

  function toggleVideo(): boolean {
    videoOff.value = !videoOff.value
    for (const track of localStream.value?.getVideoTracks() ?? []) track.enabled = !videoOff.value
    return videoOff.value
  }

  function closePeer(stopTracks = true) {
    try {
      pc?.close()
    } catch {
      /* ignore */
    }
    pc = null
    if (stopTracks) {
      for (const track of localStream.value?.getTracks() ?? []) track.stop()
      localStream.value = null
    }
    remoteStream.value = null
    muted.value = false
  }

  function close() {
    closePeer(true)
  }

  return {
    localStream,
    remoteStream,
    muted,
    videoOff,
    startCall,
    answerCall,
    handleSignal,
    toggleMute,
    toggleVideo,
    close,
  }
}
