import { DataProvider } from '@/components/data'
import Nav from '@/components/Nav'
import StreetRate from '@/components/StreetRate'

export default function Home() {
  return (
    <DataProvider>
      <div id="top" />
      <Nav />
      {/* Sections not yet moved to the new design. */}
      <div className="bg-white">
        <StreetRate />
      </div>
    </DataProvider>
  )
}
