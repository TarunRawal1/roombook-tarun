
import { useEffect, useState } from "react";
import {
  getRooms,
  getUsers,
  suggestSlots,
  createBooking
} from "../api.js";

export default function FindSlot({ onBookingSuccess }) {

  // Form states
  const [roomId, setRoomId] = useState("");
  const [creatorId, setCreatorId] = useState("");
  const [rooms, setRooms] = useState([]);
  const [users, setUsers] = useState([]);
  const [suggestions, setSuggestions] = useState([]);

  const [attendeeIds, setAttendeeIds] = useState([]);
  const [date, setDate] = useState("2026-12-07");
  const [duration, setDuration] = useState(30);

  const [loading, setLoading] = useState(true);
  const [suggestionLoading, setSuggestionLoading] = useState(false);
  const [error, setError] = useState(null);

  // Fetch rooms and users
  useEffect(() => {
    async function fetchData() {
      try {
        setLoading(true);
        setError(null);

        const [roomsData, usersData] = await Promise.all([
          getRooms(),
          getUsers()
        ]);

        setRooms(roomsData);
        setUsers(usersData);

      } catch (err) {
        setError(err.message);
      } finally {
        setLoading(false);
      }
    }

    fetchData();
  }, []);

  // Find available slots
  async function handleFindSlots() {
    try {
      setSuggestionLoading(true);
      setError(null);
      setSuggestions([]);

      const data = await suggestSlots(roomId, {
        date: date,
        attendee_ids: attendeeIds,
        duration_minutes: duration
      });

      setSuggestions(data.suggestions);

    } catch (err) {
      setError(err.message);
    } finally {
      setSuggestionLoading(false);
    }
  }

  // Book selected slot
  async function handleBookSlot(slot) {
    try {
      await createBooking({
        room_id: Number(roomId),
        creator_id: Number(creatorId),
        title: "Meeting",
        attendee_ids: attendeeIds,
        start: slot.start,
        end: slot.end
      });

      alert("Meeting booked successfully!");

      onBookingSuccess();

      await handleFindSlots();

    } catch (err) {
      if (err.status === 409) {
        alert("This slot is no longer available. Finding new slots...");
        await handleFindSlots();
      } else {
        alert(err.message);
      }
    }
  }

  return (
    <section className="card">
      <h2>Find a Slot</h2>

      {/* Room selection */}
      <div>
        <label>Select Room</label>

        <select
          value={roomId}
          onChange={(e) => {
            setRoomId(e.target.value);
            setSuggestions([]);
          }}
        >
          <option value="">Choose a room</option>

          {rooms.map((room) => (
            <option key={room.id} value={room.id}>
              {room.name}
            </option>
          ))}
        </select>
      </div>

      {/* Creator selection */}
      <div>
        <label>Select Booking Creator</label>

        <select
          value={creatorId}
          onChange={(e) => {
            const selectedId = Number(e.target.value);
            setCreatorId(selectedId);
            setAttendeeIds([]);
            setSuggestions([]);
          }}
        >
          <option value="">Choose creator</option>

          {users.map((user) => (
            <option key={user.id} value={user.id}>
              {user.name} ({user.role})
            </option>
          ))}
        </select>
      </div>

      {/* Attendee selection */}
      <div>
        <label>Select Attendees</label>

        <select
          multiple
          value={attendeeIds}
          onChange={(e) => {
            const selectedIds = Array.from(
              e.target.selectedOptions,
              (option) => Number(option.value)
            );

            setAttendeeIds(selectedIds);
            setSuggestions([]);
          }}
        >
          {users
            .filter((user) => user.id !== creatorId)
            .map((user) => (
              <option key={user.id} value={user.id}>
                {user.name} ({user.role})
              </option>
            ))}
        </select>
      </div>

      {/* Date selection */}
      <div>
        <label>Select Date</label>

        <input
          type="date"
          value={date}
          onChange={(e) => {
            setDate(e.target.value);
            setSuggestions([]);
          }}
        />
      </div>

      {/* Duration selection */}
      <div>
        <label>Meeting Duration</label>

        <select
          value={duration}
          onChange={(e) => {
            setDuration(Number(e.target.value));
            setSuggestions([]);
          }}
        >
          <option value={15}>15 minutes</option>
          <option value={30}>30 minutes</option>
          <option value={60}>60 minutes</option>
          <option value={90}>90 minutes</option>
          <option value={120}>120 minutes</option>
          <option value={240}>240 minutes</option>
        </select>
      </div>

      {/* Find slots button */}
      <button
        onClick={handleFindSlots}
        disabled={!roomId || !creatorId || suggestionLoading || loading}
      >
        {suggestionLoading ? "Finding slots..." : "Find Available Slots"}
      </button>

      {/* Display errors */}
      {error && <p className="error">{error}</p>}

      {/* Display suggestions */}
      {suggestions.map((slot, index) => (
        <div key={index} className="card">
          <h4>Suggestion {index + 1}</h4>

          <p>
            Start: {new Date(slot.start).toLocaleTimeString("en-IN", {
              hour: "2-digit",
              minute: "2-digit"
            })}
          </p>

          <p>
            End: {new Date(slot.end).toLocaleTimeString("en-IN", {
              hour: "2-digit",
              minute: "2-digit"
            })}
          </p>

          <button
            onClick={() => handleBookSlot(slot)}
            disabled={!creatorId}
          >
            Book This Slot
          </button>
        </div>
      ))}

      {!suggestionLoading && suggestions.length === 0 && (
        <p>No suggestions available. Find a slot to see availability.</p>
      )}

    </section>
  );
}
