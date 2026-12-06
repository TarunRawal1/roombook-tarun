# RoomBook – Implementation Notes

## 1. Overview

This document covers the decisions made while implementing the RoomBook assignment, along with the limitations and areas that could be improved with more time.

The implementation was completed incrementally across the requested branches:

- `fix/back-to-back-bookings`
- `feat/suggest-slots`
- `feat/prevent-double-booking`
- `feat/find-slot-ui`

### Assumptions

- All scheduling times are treated as IST.
- The requested date is a working day.
- Attendee availability is checked across all rooms, not just the selected room.
- Meetings of 30 minutes or less are allowed to overlap the lunch period, based on the assignment's exception.

## 4. Double-booking prevention

Checking for an existing booking before inserting a new one is not sufficient when two requests arrive at nearly the same time. Both requests could pass the availability check before either inserts its booking.

The application uses SQLite, so I used `BEGIN IMMEDIATE` before performing the booking availability check. This obtains a write reservation before the check-and-insert operation.

The booking operation then checks for an existing overlap and returns HTTP 409 when a conflict is found.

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

## Known Limitations

1. **Booking validation:** The 15-minute cleaning buffer is implemented in slot suggestions, but direct booking does not enforce it. Similarly, the intern/Board Room restriction should also be enforced in the booking endpoint. With more time, I would centralise these scheduling validations and reuse them in both endpoints.

2. **Concurrency testing:** SQLite `BEGIN IMMEDIATE` is used to prevent simultaneous overlapping bookings. However, a dedicated concurrent booking test has not been added. With more time, I would test two simultaneous requests and verify that exactly one succeeds (201) while the other receives a 409 Conflict. For production PostgreSQL, I would also consider database-level protection against overlapping reservations.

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
