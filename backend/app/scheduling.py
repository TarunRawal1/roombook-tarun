from datetime import datetime, date, time, timedelta

def overlaps(a_start: datetime, a_end: datetime, b_start: datetime, b_end: datetime) -> bool:
    """True if the time range a overlaps the time range b."""
    return a_start < b_end and b_start < a_end



def overlaps_lunch(start: datetime, end: datetime) -> bool:
    lunch_start = start.replace(hour=13, minute=0)
    lunch_end = start.replace(hour=14, minute=0)

    duration = end - start

    # Meetings of 30 minutes or less are exempt
    if duration <= timedelta(minutes=30):
        return False

    return overlaps(start, end, lunch_start, lunch_end)

def generate_candidates(meeting_date: date, duration_minutes: int):
    if meeting_date.weekday() >= 5:
          return []
    work_start = datetime.combine(meeting_date, time(9, 30))
    work_end = datetime.combine(meeting_date, time(18, 30))
    duration = timedelta(minutes=duration_minutes)
    candidates = []
    current = work_start

    while current + duration <= work_end:
        end = current + duration
      
        if not overlaps_lunch(current, end):
            candidates.append((current, end))

        current += timedelta(minutes=15)
    return candidates


def is_room_available(candidate_start, candidate_end, bookings):
    candidate_end_with_buffer = candidate_end

    if (candidate_end - candidate_start) > timedelta(minutes=60):
        candidate_end_with_buffer += timedelta(minutes=15)

    for booking in bookings:
        existing_end = booking.end

        if (booking.end - booking.start) > timedelta(minutes=60):
            existing_end += timedelta(minutes=15)

        if overlaps(
            candidate_start,
            candidate_end_with_buffer,
            booking.start,
            existing_end
        ):
            return False

    return True

def are_attendees_available(candidate_start, candidate_end, bookings):
    for booking in bookings:
        if overlaps(
            candidate_start,
            candidate_end,
            booking.start,
            booking.end
        ):
            return False

    return True