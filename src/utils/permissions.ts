import { CURRENT_USER, Meeting, UserRole } from '../data';

export interface Permissions {
    // Room permissions
    canEditRoom: boolean;
    canViewRoom: boolean;

    // Meeting permissions
    canEditMeeting: boolean;
    canViewMeeting: boolean;
    canDeleteMeeting: boolean;

    // Meeting host permissions
    canEditParticipants: boolean;
    canStartMeeting: boolean;
    canStopMeeting: boolean;
    canViewQR: boolean;
    canStartQR: boolean;
    canStopQR: boolean;
    canReviewAttendance: boolean;
    canFinalizeAttendance: boolean;

    // Participant permissions
    canScanQR: boolean;
    canViewParticipants: boolean;
}

export function getMeetingPermissions(meeting: Meeting): Permissions {
    const isHost = meeting.host === CURRENT_USER.id;
    const isParticipant = meeting.participantIds.includes(CURRENT_USER.id);
    const isAdmin = CURRENT_USER.role === 'Admin';
    const isEmployee = CURRENT_USER.role === 'Employee';

    return {
        // Room permissions (handled separately)
        canEditRoom: isAdmin,
        canViewRoom: true, // Everyone can view rooms

        // Meeting permissions
        canEditMeeting: (isEmployee && isHost) || isAdmin, // Host employee or admin can edit
        canViewMeeting: isHost || isParticipant || isAdmin, // Host, participants, or admin can view
        canDeleteMeeting: (isEmployee && isHost) || isAdmin, // Host employee or admin can delete

        // Meeting host permissions (host or admin)
        canEditParticipants: (isEmployee && isHost) || isAdmin,
        canStartMeeting: (isEmployee && isHost) || isAdmin,
        canStopMeeting: (isEmployee && isHost) || isAdmin,
        canViewQR: (isEmployee && isHost) || isAdmin,
        canStartQR: (isEmployee && isHost) || isAdmin,
        canStopQR: (isEmployee && isHost) || isAdmin,
        canReviewAttendance: (isEmployee && isHost) || isAdmin,
        canFinalizeAttendance: (isEmployee && isHost) || isAdmin,

        // Participant permissions (employees who are invited but not host)
        canScanQR: isEmployee && isParticipant && !isHost && meeting.attendanceMethod !== 'None',
        canViewParticipants: isHost || isParticipant || isAdmin, // Can see participant list if involved
    };
}

export function getRoomPermissions(): { canEdit: boolean; canView: boolean } {
    return {
        canEdit: CURRENT_USER.role === 'Admin',
        canView: true,
    };
}

export function canCreateMeeting(): boolean {
    return CURRENT_USER.role === 'Employee' || CURRENT_USER.role === 'Admin';
}

export function isAdmin(): boolean {
    return CURRENT_USER.role === 'Admin';
}

export function isEmployee(): boolean {
    return CURRENT_USER.role === 'Employee';
}

export function getCurrentUserId(): number {
    return CURRENT_USER.id;
}

export function getCurrentUserRole(): UserRole {
    return CURRENT_USER.role;
}
