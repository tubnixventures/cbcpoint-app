<template>
  <div class="flex min-h-screen flex-col bg-slate-100 lg:flex-row">
    <div class="hidden flex-1 flex-col justify-between bg-brand-800 p-10 text-white lg:flex">
      <div class="flex items-center gap-2">
        <span class="flex h-10 w-10 items-center justify-center rounded-xl bg-white text-sm font-black text-brand-700">CB</span>
        <span class="text-lg font-bold">CBCPoint</span>
      </div>
      <div>
        <h1 class="max-w-md text-3xl font-bold leading-tight">One portal for the whole school community.</h1>
        <p class="mt-3 max-w-md text-brand-100">Academics, finance, messaging, and M-Pesa collections — secured per school.</p>
      </div>
      <p class="text-sm text-brand-200">Kenya CBC · 2-6-3-3-3 · TVET & University ready</p>
    </div>
    <div class="flex flex-1 items-center justify-center px-4 py-10 sm:px-8">
      <div class="w-full max-w-md">
        <div class="mb-6 flex items-center gap-2 lg:hidden">
          <span class="flex h-9 w-9 items-center justify-center rounded-xl bg-brand-600 text-sm font-black text-white">CB</span>
          <span class="text-base font-bold text-slate-900">CBCPoint</span>
        </div>
        <RouterView />
      </div>
    </div>
  </div>
</template>
