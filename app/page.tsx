import { DataProvider } from '@/components/data'
import Nav from '@/components/Nav'
import Hero from '@/components/Hero'
import Ticker from '@/components/Ticker'
import Tools from '@/components/Tools'
import Calculator from '@/components/Calculator'
import Board from '@/components/Board'
import StreetRate from '@/components/StreetRate'

export default function Home() {
  return (
    <DataProvider>
      <div id="top" />
      <Nav />
      <Hero />
      <Ticker />
      <Tools />
      <Calculator />
      <Board />
      {/* Sections not yet moved to the new design. */}
      <div className="bg-white">
        <StreetRate />
      </div>
    </DataProvider>
  )
}
