<template>
  <div class="flex min-h-screen w-full max-w-full flex-col overflow-x-clip bg-slate-100 lg:flex-row">
    <div class="hidden flex-1 flex-col justify-between bg-brand-800 p-10 text-white lg:flex">
      <div class="flex items-center gap-2.5">
        <span class="flex h-10 w-10 items-center justify-center rounded-xl bg-white font-display text-sm font-black text-brand-700">CB</span>
        <span class="font-display text-lg font-bold tracking-tight">CBCPoint</span>
      </div>
      <div>
        <h1 class="max-w-md font-display text-3xl font-bold leading-tight tracking-tight">One portal for the whole school community.</h1>
        <p class="mt-3 max-w-md text-brand-100">Academics, finance, messaging, and M-Pesa collections — secured per school.</p>
      </div>
      <p class="text-sm text-brand-200">Kenya CBC · 2-6-3-3-3 · TVET & University ready</p>
    </div>
    <div class="flex w-full min-w-0 max-w-full flex-1 flex-col items-center justify-center overflow-x-clip px-4 py-8 sm:px-8 sm:py-10">
      <div class="w-full min-w-0 max-w-md">
        <div class="mb-6 flex items-center gap-2.5 lg:hidden">
          <span class="flex h-9 w-9 items-center justify-center rounded-xl bg-brand-600 font-display text-sm font-black text-white">CB</span>
          <span class="font-display text-base font-bold tracking-tight text-slate-900">CBCPoint</span>
        </div>
        <div class="w-full min-w-0 max-w-full">
          <RouterView />
        </div>
      </div>
      <footer class="mt-8 flex max-w-md flex-wrap justify-center gap-x-4 gap-y-2 text-xs text-slate-500">
        <RouterLink to="/about" class="hover:text-brand-700 hover:underline">About</RouterLink>
        <RouterLink to="/leadership" class="hover:text-brand-700 hover:underline">Leadership</RouterLink>
        <RouterLink to="/privacy" class="hover:text-brand-700 hover:underline">Privacy</RouterLink>
        <RouterLink to="/terms" class="hover:text-brand-700 hover:underline">Terms</RouterLink>
        <span class="basis-full text-center">CBCPoint is powered by Pansoft Technologies · Kenya</span>
      </footer>
    </div>
  </div>
</template>
