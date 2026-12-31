import type { Metadata } from 'next'

export const metadata: Metadata = { title: 'Video' }

/** Fills the screen and repeats, so it can stay open on a TV. */
export default function VideoPage() {
  return (
    <main className="navy-page h-dvh bg-navy">
      {/* Browsers only start a video on their own when it is muted. */}
      <video
        src="/videos/kodis-kitchen-tv.mp4"
        aria-label="How the Kodi's Kitchen subscription plan works"
        autoPlay
        muted
        loop
        playsInline
        controls
        className="size-full object-contain"
      />
    </main>
  )
}
