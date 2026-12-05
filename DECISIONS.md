# RoomBook – Implementation Notes

## 1. Overview

This document covers the decisions made while implementing the RoomBook assignment, along with the limitations and areas that could be improved with more time.

The implementation was completed incrementally across the requested branches:

- `fix/back-to-back-bookings`
- `feat/suggest-slots`
- `feat/prevent-double-booking`
- `feat/find-slot-ui`

## 2. Back-to-back bookings

The original overlap check treated bookings that ended and started at the same time as conflicting.

I changed the condition to use half-open intervals:

```python
a_start < b_end and b_start < a_end
```

This allows a booking to start exactly when another booking ends, while still rejecting actual overlaps.

I also added a regression test for two consecutive bookings in the same room.

## 3. Slot suggestions

The suggestion endpoint generates candidate slots at 15-minute intervals between 09:30 and 18:30, Monday to Friday.

Each candidate is checked against the following conditions:

- The requested duration is between 15 and 240 minutes and is a multiple of 15.
- The slot falls within working hours.
- The slot does not overlap lunch for meetings longer than 30 minutes.
- The room is available.
- The selected attendees do not have another booking at that time.
- Interns are not offered the Board Room.

The endpoint returns up to three available slots, ordered from earliest to latest.

I kept candidate generation and availability checks in the scheduling module rather than putting all the logic directly inside the API route. This makes the scheduling logic easier to test and maintain.

### Assumptions

- All scheduling times are treated as IST.
- The requested date is a working day.
- Attendee availability is checked across all rooms, not just the selected room.
- Meetings of 30 minutes or less are allowed to overlap the lunch period, based on the assignment's exception.

## 4. Double-booking prevention

Checking for an existing booking before inserting a new one is not sufficient when two requests arrive at nearly the same time. Both requests could pass the availability check before either inserts its booking.

The application uses SQLite, so I used `BEGIN IMMEDIATE` before performing the booking availability check. This obtains a write reservation before the check-and-insert operation.

The booking operation then checks for an existing overlap and returns HTTP 409 when a conflict is found.

### Limitations

This approach is specific to SQLite and its transaction locking behaviour. It is not a replacement for a database-level exclusion constraint.

For a PostgreSQL deployment, I would prefer a database-level constraint or an appropriate locking strategy so that overlapping bookings are prevented even if another application path attempts to insert them.

I have not completed a dedicated concurrent-request regression test, so the concurrency behaviour still needs automated verification.

## 5. Frontend implementation

I added a Find a Slot interface where users can:

- Select a room, creator, attendees, date and duration.
- Request available time suggestions.
- View the suggested slots.
- Book a slot directly from the results.

The frontend displays loading and error states. If a booking fails with a 409 conflict, it informs the user that the slot is no longer available and refreshes the suggestions.

The booking list is also refreshed after a successful booking so that the latest data is visible without manually reloading the page.

## 6. Known limitations and remaining work

The following items were not fully completed within the assignment time limit:

1. **Cleaning buffer:** The requirement for a 15-minute cleaning buffer after meetings longer than 60 minutes has not been implemented in room availability checks.
2. **Concurrency test:** A dedicated test with two simultaneous overlapping booking requests has not been added.
3. **Database constraints:** The current concurrency handling relies on SQLite transaction behaviour. A production PostgreSQL implementation should use stronger database-level protection.
4. **Booking validation:** I would add further server-side validation for all scheduling restrictions, including the intern/Board Room rule, so that the rules are enforced even when bookings are created without using the suggestion flow.
5. **Timezone handling:** I would standardise timezone-aware datetime handling throughout the API and database layer.

## 7. What I would improve with more time

- Implement and test the cleaning buffer for longer meetings.
- Add a concurrency test that sends two overlapping booking requests at the same time and verifies that only one succeeds.
- Move to PostgreSQL and implement database-level protection against overlapping room bookings.
- Add more tests for lunch boundaries, weekends, invalid durations, room capacity and attendee conflicts.
- Improve validation and error handling around booking creation.
- Add tests for stale suggestions and frontend booking failures.

## 8. AI assistance

I used AI assistance during development to understand parts of the existing codebase, discuss implementation approaches, and troubleshoot errors.

I reviewed the suggestions before applying them rather than accepting them directly.

One suggestion incorrectly treated a 30-minute meeting overlapping the lunch period as invalid. I checked the assignment requirement again and rejected that suggestion because meetings of 30 minutes or less are explicitly exempt from the lunch restriction.

The final implementation decisions were based on the assignment requirements and the behaviour I verified while testing the application.
