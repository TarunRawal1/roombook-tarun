import { useState } from "react";
import DateNav from "./components/DateNav.jsx";
import RoomList from "./components/RoomList.jsx";
import BookingList from "./components/BookingList.jsx";
import FindSlot from "./components/FindSlots.jsx";

const FIRST_SEEDED_DAY = "2026-12-07";

export default function App() {
  const [date, setDate] = useState(FIRST_SEEDED_DAY);
  const [refreshKey, setRefreshKey] = useState(0);

  return (
    <main>
      <header>
        <h1>RoomBook</h1>
        <DateNav date={date} onChange={setDate} />
      </header>

      <div className="layout">
        <RoomList />

        <BookingList date={date} refreshKey={refreshKey} />

        <FindSlot
          onBookingSuccess={() => setRefreshKey(prev => prev + 1)}
        />
      </div>
    </main>
  );
}