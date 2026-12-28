# AttendX Meeting Portal - Entity Relationship Diagram

This diagram shows the production database schema with Redis-backed QR sessions.

## Architecture Overview

**PostgreSQL**: Persistent data (meetings, users, final attendance)  
**Redis**: Ephemeral QR session data (rotating codes, real-time scans)

## PostgreSQL Schema

```mermaid
erDiagram
    roles ||--o{ users : "has"
    roles {
        bigint role_id PK
        varchar role_name UK "UNIQUE"
    }

    users ||--o{ meetings : "hosts"
    users ||--o{ meeting_participants : "attends"
    users {
        varchar employee_id PK "varchar(50)"
        varchar full_name "varchar(150)"
        varchar email UK "varchar(150) UNIQUE"
        varchar password_hash "varchar(255)"
        bigint role_id FK
        varchar status "varchar(20)"
        timestamp created_at
        timestamp updated_at
    }

    rooms ||--o{ meetings : "held_in"
    rooms {
        bigint room_id PK
        varchar room_name "varchar(100)"
        varchar location_description "varchar(255)"
        int capacity
        boolean active
        timestamp created_at
        timestamp updated_at
    }

    meetings ||--o{ meeting_participants : "includes"
    meetings ||--o{ meeting_history : "tracks"
    meetings {
        bigint meeting_id PK
        bigint room_id FK "nullable"
        varchar host_id FK "varchar(50)"
        varchar meeting_name "varchar(150)"
        text description
        timestamp start_time
        timestamp end_time
        varchar meeting_status "varchar(30)"
        varchar qr_type "varchar(20) STATIC|DYNAMIC"
        timestamp created_at
        timestamp updated_at
    }

    meeting_participants {
        bigint participant_id PK
        bigint meeting_id FK
        varchar employee_id FK "varchar(50)"
        varchar attendance_status "varchar(20)"
        timestamp attendance_marked_at
        boolean is_host "DEFAULT false"
        varchar validation_status "varchar(20)"
        timestamp invited_at
    }

    meeting_history {
        bigint history_id PK
        bigint meeting_id FK
        varchar action_type "varchar(30)"
        timestamp updated_at
    }
```

## Redis Data Structures

QR session data is stored in Redis with automatic expiration (TTL).

### Key Patterns

```
qr:session:{meeting_id}:{session_type}     # Session metadata
qr:code:{meeting_id}                       # Current QR code
qr:scans:{meeting_id}:{session_type}       # Scan attempts list
qr:participants:{meeting_id}               # Set of scanned employee_ids
```

### Data Structure Examples

**1. Active QR Session (Hash)**
```redis
Key: qr:session:{meeting_id}:entry
TTL: 3600 seconds (expires after meeting)

{
  "session_type": "ENTRY",
  "started_at": "2024-01-15T14:00:00Z",
  "current_qr": "QR-12345-ENTRY-1705327200",
  "last_rotated": "2024-01-15T14:00:03Z",
  "rotation_interval": 3,
  "is_active": true,
  "scan_count": 15
}
```

**2. Rotating QR Code (String)**
```redis
Key: qr:code:{meeting_id}
TTL: 10 seconds (regenerated every 3 seconds)

Value: "QR-12345-ENTRY-1705327203"
```

**3. Real-time Scan Attempts (List)**
```redis
Key: qr:scans:{meeting_id}:entry
TTL: 3600 seconds

[
  {
    "employee_id": "EMP001",
    "scanned_at": "2024-01-15T14:01:23Z",
    "qr_code": "QR-12345-ENTRY-1705327283",
    "latitude": 40.7580,
    "longitude": -73.9855,
    "validation": "Valid"
  },
  ...
]
```

**4. Scanned Participants Set (Set)**
```redis
Key: qr:participants:{meeting_id}
TTL: 3600 seconds

["EMP001", "EMP002", "EMP003", ...]
```

## Data Flow: Redis → PostgreSQL

### Static QR Workflow
1. **Meeting created** → `qr_type = 'STATIC'` in PostgreSQL
2. **Host views QR** → Generate QR code in Redis with TTL
3. **Participant scans** → Validate in Redis, track scan attempt
4. **Mark attendance** → Update `meeting_participants.attendance_status` in PostgreSQL
5. **Session expires** → Redis auto-deletes with TTL
6. **Final status persists** → Only final attendance in PostgreSQL

### Dynamic QR Workflow
1. **Host starts Entry session** → Create session in Redis
2. **QR rotates** (3s) → Update `qr:code:{meeting_id}` in Redis
3. **Participants scan** → Validate & track in Redis
4. **Host stops session** → Mark session inactive in Redis
5. **Host starts Exit session** → New session in Redis
6. **Participants scan exit** → Track in Redis
7. **Host finalizes** → Reconcile scans, persist final attendance to PostgreSQL
8. **Redis TTL expires** → All session data auto-deleted

## PostgreSQL Table Descriptions

### Core Tables

**roles**
- System roles: `Admin`, `Employee`
- Admin: Edit rooms, view meetings (read-only)
- Employee: Create/manage own meetings, QR access, attendance review

**users**
- System users (employees)
- Authentication via `password_hash`
- `employee_id` is primary key (varchar for flexibility)
- `role_id` FK to roles table

**rooms**
- Meeting rooms with capacity
- `active` flag for maintenance/availability
- Currently optional (online meetings don't require rooms)

**meetings**
- Central entity for all meetings
- `host_id` FK to users (meeting creator)
- `qr_type`: `STATIC`, `DYNAMIC`, or `NULL` (no attendance)
- `meeting_status`: Scheduled, In Progress, Completed, Cancelled

**meeting_participants**
- Junction table: meetings ↔ users
- Tracks invitation and **final attendance status**
- `is_host`: Denormalized flag for quick permission checks
- `attendance_status`: Present, Absent, Needs Review, Not Marked
- `validation_status`: Overall validation result (after reconciliation)
- `attendance_marked_at`: Timestamp of final attendance decision

**meeting_history**
- Audit trail for meeting changes
- Tracks: Created, Updated, Started, Ended, QR Started, QR Stopped, Attendance Finalized
- `action_type` examples: "MEETING_CREATED", "QR_SESSION_STARTED", "ATTENDANCE_FINALIZED"

## Redis Session Management

### Why Redis for QR Sessions?

**Benefits:**
- ⚡ **Fast writes** for rotating QR codes (every 3 seconds)
- 🔥 **Low latency** for real-time scan validation
- 🗑️ **Auto-expiration** with TTL (no cleanup jobs needed)
- 📊 **Real-time dashboards** for host (live scan counts)
- 💾 **Reduced DB load** (don't persist temporary data)

**What doesn't need persistence:**
- Rotating QR codes (temporary by design)
- Failed/duplicate scan attempts (only final status matters)
- Real-time session state (expires after meeting)
- Intermediate validation checks

### Redis TTL Strategy

```
Session started     →  TTL: 2 hours (buffer for long meetings)
QR code generated   →  TTL: 10 seconds (regenerated every 3s)
Scan attempts list  →  TTL: 2 hours (expires with session)
Participants set    →  TTL: 2 hours (expires with session)
```

### Persistence Rules

**Only persist to PostgreSQL:**
1. ✅ Final attendance status (Present/Absent)
2. ✅ Validation status (Valid/Needs Review)
3. ✅ Manual override reasons
4. ✅ Attendance finalized timestamp
5. ✅ Meeting history actions

**Never persist to PostgreSQL:**
1. ❌ Individual QR codes
2. ❌ Rotation timestamps
3. ❌ Failed scan attempts
4. ❌ Real-time session state
5. ❌ Intermediate validation results

## Permission Model

### Admin Role (`role_id = 1`)
- ✅ Can edit room details (create, update, delete)
- ✅ Can view all meetings
- ❌ Cannot edit meetings
- ❌ Cannot create meetings
- ❌ Cannot access QR codes or review attendance

### Employee Role (`role_id = 2`)
- ✅ Can create meetings
- ✅ Can edit **their own** meetings (where `host_id = employee_id`)
- ✅ Can manage QR sessions for their meetings
- ✅ Can review and finalize attendance for their meetings
- ✅ Can scan QR codes as a participant
- ❌ Cannot edit room details
- ❌ Cannot edit other employees' meetings

### Permission Checks

```sql
-- Check if user can edit meeting
SELECT EXISTS(
  SELECT 1 FROM meetings 
  WHERE meeting_id = ? AND host_id = ?
);

-- Check if user is host
SELECT is_host FROM meeting_participants
WHERE meeting_id = ? AND employee_id = ?;

-- Check if user can edit rooms
SELECT role_name FROM roles r
JOIN users u ON u.role_id = r.role_id
WHERE u.employee_id = ? AND r.role_name = 'Admin';
```

## Attendance Reconciliation Logic

### Static QR
```
Participant scans → Redis validation → PostgreSQL update

IF validation = 'Valid':
  attendance_status = 'Present'
ELSE IF validation = 'Different Location':
  attendance_status = 'Needs Review'
  validation_status = 'Different Location'
ELSE:
  attendance_status = 'Needs Review'
```

### Dynamic QR
```
Entry scan → Redis
Exit scan → Redis
Host finalizes → Reconcile & persist

IF entry_valid AND exit_valid:
  attendance_status = 'Present'
ELSE IF entry_valid AND NO exit_scan:
  attendance_status = 'Needs Review'
ELSE IF NO entry_scan:
  attendance_status = 'Absent'
ELSE:
  attendance_status = 'Needs Review'
```

### Manual Override
When host manually marks attendance:
```sql
UPDATE meeting_participants
SET 
  attendance_status = ?,           -- Present or Absent
  validation_status = 'Manual Override',
  attendance_marked_at = NOW()
WHERE meeting_id = ? AND participant_id = ?;

-- Record action in history
INSERT INTO meeting_history (meeting_id, action_type, updated_at)
VALUES (?, 'ATTENDANCE_OVERRIDDEN', NOW());
```

## Redis Code Patterns

### Start QR Session (Node.js example)
```javascript
await redis.hset(`qr:session:${meetingId}:entry`, {
  session_type: 'ENTRY',
  started_at: new Date().toISOString(),
  is_active: true,
  scan_count: 0
});
await redis.expire(`qr:session:${meetingId}:entry`, 7200); // 2 hours
```

### Rotate QR Code (every 3 seconds)
```javascript
const qrCode = `QR-${meetingId}-ENTRY-${Date.now()}`;
await redis.setex(`qr:code:${meetingId}`, 10, qrCode); // 10s TTL
await redis.hset(`qr:session:${meetingId}:entry`, 'last_rotated', new Date().toISOString());
```

### Validate Scan
```javascript
const currentQr = await redis.get(`qr:code:${meetingId}`);
if (scannedQr !== currentQr) {
  return { valid: false, reason: 'Expired QR' };
}

const alreadyScanned = await redis.sismember(`qr:participants:${meetingId}`, employeeId);
if (alreadyScanned) {
  return { valid: false, reason: 'Already Scanned' };
}

// Record scan
await redis.lpush(`qr:scans:${meetingId}:entry`, JSON.stringify(scanData));
await redis.sadd(`qr:participants:${meetingId}`, employeeId);
await redis.hincrby(`qr:session:${meetingId}:entry`, 'scan_count', 1);

return { valid: true };
```

### Finalize Attendance (persist to PostgreSQL)
```javascript
// Get all scans from Redis
const entryScans = await redis.lrange(`qr:scans:${meetingId}:entry`, 0, -1);
const exitScans = await redis.lrange(`qr:scans:${meetingId}:exit`, 0, -1);

// Reconcile logic
const attendanceRecords = reconcileScans(entryScans, exitScans);

// Persist to PostgreSQL
await db.query(`
  UPDATE meeting_participants
  SET attendance_status = ?, 
      validation_status = ?,
      attendance_marked_at = NOW()
  WHERE meeting_id = ? AND employee_id = ?
`, [status, validation, meetingId, employeeId]);

// Optional: Keep Redis data for host review, then let TTL expire
// Or: Explicitly delete Redis keys if no longer needed
```

## Indexing Strategy

```sql
-- Meeting lookups by host
CREATE INDEX idx_meetings_host ON meetings(host_id);

-- Participant lookups
CREATE INDEX idx_participants_meeting ON meeting_participants(meeting_id);
CREATE INDEX idx_participants_employee ON meeting_participants(employee_id);
CREATE INDEX idx_participants_composite ON meeting_participants(meeting_id, employee_id);

-- Meeting history
CREATE INDEX idx_history_meeting ON meeting_history(meeting_id);

-- User lookups
CREATE INDEX idx_users_email ON users(email);
CREATE INDEX idx_users_role ON users(role_id);

-- Room availability
CREATE INDEX idx_rooms_active ON rooms(active) WHERE active = true;
```

## Migration Notes

### Prototype → Production Schema Changes

**Removed from database (moved to Redis):**
- ❌ `qr_sessions` table → Redis hash
- ❌ `attendance_scans` table → Redis list
- ❌ `attendance_config` table → Meeting form settings (not persisted)
- ❌ `buildings` table → Can be added if location validation needed

**Simplified:**
- ✅ Single `meeting_participants` table (was 3 tables)
- ✅ `is_host` boolean (was checking `host_id`)
- ✅ Removed `Person` entity (users are employees)

**Added:**
- ✅ `roles` table (was enum)
- ✅ `meeting_history` audit trail
- ✅ `password_hash` for authentication
- ✅ Proper foreign key constraints

## Deployment Considerations

**Redis Setup:**
```bash
# Production Redis config
maxmemory 2gb
maxmemory-policy allkeys-lru
save ""  # Disable persistence (we don't need it)
```

**Monitoring:**
```bash
# Track Redis memory usage
redis-cli INFO memory

# Monitor active sessions
redis-cli KEYS "qr:session:*" | wc -l

# Check TTL on sessions
redis-cli TTL "qr:session:12345:entry"
```

**Backup Strategy:**
- ✅ PostgreSQL: Regular backups (meetings, users, attendance)
- ❌ Redis: No backups needed (ephemeral data)
- ✅ If Redis fails: Regenerate sessions on-the-fly (no data loss)
