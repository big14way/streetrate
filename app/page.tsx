import { DataProvider } from '@/components/data'
import Nav from '@/components/Nav'
import Hero from '@/components/Hero'
import Ticker from '@/components/Ticker'
import Tools from '@/components/Tools'
import Calculator from '@/components/Calculator'
import Board from '@/components/Board'
import Sources from '@/components/Sources'
import Trust from '@/components/Trust'
import Faq from '@/components/Faq'
import Closing from '@/components/Closing'
import StreetRate from '@/components/StreetRate'

export default function Home() {
  return (
    <DataProvider>
      <div id="top" />
      <Nav />
      <main>
        <Hero />
        <Ticker />
        <Tools />
        <Calculator />
        <Board />
        <Sources />
        <Trust />
        <Faq />
      </main>
      {/* Sections not yet moved to the new design. */}
      <div className="bg-white">
        <StreetRate />
      </div>
      <Closing />
    </DataProvider>
  )
}
