import { useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { Badge, Button, LinkButton, Panel, Text } from '@epam/uui';
import { AppShell } from '../ui/AppShell';
import { PageHeader } from '../ui/PageHeader';
import { DemoBar, useDemoState } from '../ui/DemoBar';
import { EmptyState, ErrorState, SkeletonCard } from '../ui/States';
import { MeetingStatusIndicator, ParticipantStack } from '../ui/Bits';
import { VIEW_STATES } from '../screens';
import { CURRENT_USER, meetings, roomById } from '../data';
import { canCreateMeeting, getMeetingPermissions, isAdmin } from '../utils/permissions';
import { AddIcon, CalendarIcon, EditIcon, ErrorIcon } from '../icons';

export function Dashboard() {
    const navigate = useNavigate();
    const [state, setState] = useDemoState(VIEW_STATES);

    const userIsAdmin = isAdmin();
    const userCanCreateMeeting = canCreateMeeting();

    const filteredMeetings = useMemo(() => {
        const upcoming = meetings.filter((m) => m.status === 'Scheduled' || m.status === 'In progress');
        return upcoming.filter((m) => m.host === CURRENT_USER.id || m.participantIds.includes(CURRENT_USER.id));
    }, []);

    // Separate lists for display
    const organizedMeetings = useMemo(() =>
        meetings.filter((m) => m.host === CURRENT_USER.id && (m.status === 'Scheduled' || m.status === 'In progress')),
        []
    );

    const invitedMeetings = useMemo(() =>
        meetings.filter((m) => m.participantIds.includes(CURRENT_USER.id) && m.host !== CURRENT_USER.id && m.status === 'Scheduled'),
        []
    );

    const organizedCount = organizedMeetings.length;
    const todayCount = filteredMeetings.filter((m) => m.date === 'Tue, 22 Dec').length;
    const needsReviewCount = meetings.filter((m) => m.host === CURRENT_USER.id && m.attendanceMethod !== 'None' && m.phase === 'Ended').length;

    if (state === 'loading') {
        return (
            <AppShell>
                <PageHeader
                    title="Good morning, Marcus"
                    subtitle="Tuesday, 22 December"
                    actions={ <Button caption="New meeting" color="primary" icon={ AddIcon } onClick={ () => navigate('/meetings/new') } /> }
                />
                <div role="status" aria-busy="true" aria-label="Loading dashboard">
                    <div className="grid grid--4">
                        <SkeletonCard lines={ 1 } />
                        <SkeletonCard lines={ 1 } />
                        <SkeletonCard lines={ 1 } />
                        <SkeletonCard lines={ 1 } />
                    </div>
                    <div className="mt-18">
                        <SkeletonCard lines={ 8 } />
                    </div>
                </div>
                <DemoBar options={ VIEW_STATES } value={ state } onChange={ setState } />
            </AppShell>
        );
    }

    if (state === 'error') {
        return (
            <AppShell>
                <PageHeader title="Good morning, Marcus" subtitle="Tuesday, 22 December" />
                <ErrorState icon={ ErrorIcon } title="Unable to load dashboard" description="We couldn't retrieve your meetings and metrics." reference="DASH-500-7F2A" onRetry={ () => setState('default') } />
                <DemoBar options={ VIEW_STATES } value={ state } onChange={ setState } />
            </AppShell>
        );
    }

    if (state === 'empty') {
        return (
            <AppShell>
                <PageHeader
                    title="Good morning, Marcus"
                    subtitle="Tuesday, 22 December"
                    actions={ <Button caption="New meeting" color="primary" icon={ AddIcon } onClick={ () => navigate('/meetings/new') } /> }
                />
                <EmptyState
                    icon={ CalendarIcon }
                    title="No meetings scheduled"
                    description="You don't have any upcoming meetings. Create your first meeting to get started."
                    actionLabel="Create meeting"
                    onAction={ () => navigate('/meetings/new') }
                    secondaryLabel="View all meetings"
                    onSecondary={ () => navigate('/meetings') }
                />
                <DemoBar options={ VIEW_STATES } value={ state } onChange={ setState } />
            </AppShell>
        );
    }

    return (
        <AppShell>
            <PageHeader
                title={ `Good morning, ${CURRENT_USER.name}` }
                subtitle="Tuesday, 22 December"
                actions={
                    userCanCreateMeeting ? (
                        <Button caption="New meeting" color="primary" icon={ AddIcon } onClick={ () => navigate('/meetings/new') } />
                    ) : undefined
                }
            />

            {/* Metrics */}
            <div className="grid grid--3">
                <Panel background="surface-main" shadow cx="card">
                    <div className="card__body">
                        <Text size="none" fontSize="14" lineHeight="18" color="secondary">Today's meetings</Text>
                        <Text size="none" fontSize="30" lineHeight="36" fontWeight="600">{todayCount}</Text>
                        <Text size="none" fontSize="12" lineHeight="18" color="info">{todayCount > 0 ? '1 in progress' : 'All upcoming'}</Text>
                    </div>
                </Panel>
                <Panel background="surface-main" shadow cx="card">
                    <div className="card__body">
                        <Text size="none" fontSize="14" lineHeight="18" color="secondary">Organized by me</Text>
                        <Text size="none" fontSize="30" lineHeight="36" fontWeight="600">{organizedCount}</Text>
                        <Text size="none" fontSize="12" lineHeight="18" color="secondary">Upcoming</Text>
                    </div>
                </Panel>
                <Panel background="surface-main" shadow cx="card">
                    <div className="card__body">
                        <Text size="none" fontSize="14" lineHeight="18" color="secondary">Attendance reviews</Text>
                        <Text size="none" fontSize="30" lineHeight="36" fontWeight="600">{needsReviewCount}</Text>
                        <Text size="none" fontSize="12" lineHeight="18" color="secondary">
                            {needsReviewCount > 0 ? 'Action needed' : 'All complete'}
                        </Text>
                    </div>
                </Panel>
            </div>

            {/* Meetings Created by Me - Only for Employees */}
            {userCanCreateMeeting && organizedMeetings.length > 0 && (
                <div className="mt-18">
                    <Panel background="surface-main" shadow cx="card">
                        <div className="card__head">
                            <Text size="none" fontSize="18" lineHeight="24" fontWeight="600">My Meetings</Text>
                            <LinkButton caption="View all" onClick={ () => navigate('/meetings') } />
                        </div>

                        <ul className="rows">
                            {organizedMeetings.map((m) => {
                                const permissions = getMeetingPermissions(m);
                                return (
                                    <li key={ m.id } className="rows__item">
                                        <div className="rows__time">
                                            <Text size="none" fontSize="14" lineHeight="18" fontWeight="600">{m.start}</Text>
                                            <Text size="none" fontSize="12" lineHeight="18" color="secondary">{m.end}</Text>
                                        </div>
                                        <div className="rows__main">
                                            <div style={ { display: 'flex', alignItems: 'center', gap: '6px', marginBottom: '3px' } }>
                                                <LinkButton caption={ m.title } onClick={ () => navigate(`/meetings/${m.id}`) } />
                                                {m.attendanceMethod !== 'None' && <Badge caption={ m.attendanceMethod } size="18" color="info" fill="outline" />}
                                            </div>
                                            <Text size="none" fontSize="12" lineHeight="18" color="secondary">
                                                {roomById(m.roomId)?.name ?? 'Online'} · {m.participantIds.length} participants
                                            </Text>
                                        </div>
                                        <ParticipantStack ids={ m.participantIds } />
                                        <MeetingStatusIndicator status={ m.status } />
                                        <div className="rows__actions">
                                            {permissions.canEditMeeting && (
                                                <Button caption="Edit" size="30" icon={ EditIcon } fill="outline" color="secondary" onClick={ () => navigate(`/meetings/${m.id}/edit`) } />
                                            )}
                                            {permissions.canStartMeeting && m.phase === 'Not Started' && m.status === 'Scheduled' && (
                                                <Button caption="Start" size="30" color="primary" onClick={ () => navigate(`/meetings/${m.id}?action=start`) } />
                                            )}
                                            {permissions.canViewQR && m.attendanceMethod === 'Static QR' && m.staticQRCode && (
                                                <Button caption="View QR" size="30" fill="outline" color="secondary" onClick={ () => navigate(`/meetings/${m.id}/qr/static`) } />
                                            )}
                                            {permissions.canStartQR && m.attendanceMethod === 'Dynamic QR' && m.phase === 'Started' && (
                                                <Button caption="Start Entry QR" size="30" color="primary" onClick={ () => navigate(`/meetings/${m.id}/qr/dynamic?session=entry`) } />
                                            )}
                                            {permissions.canReviewAttendance && m.attendanceMethod !== 'None' && (m.phase === 'Ended' || m.phase === 'In Progress') && (
                                                <Button caption="Review" size="30" fill="outline" color="secondary" onClick={ () => navigate(`/meetings/${m.id}/attendance/review`) } />
                                            )}
                                        </div>
                                    </li>
                                );
                            })}
                        </ul>
                    </Panel>
                </div>
            )}

            {/* Meetings Scheduled for Me - Only for Employees */}
            {userCanCreateMeeting && invitedMeetings.length > 0 && (
                <div className="mt-18">
                    <Panel background="surface-main" shadow cx="card">
                        <div className="card__head">
                            <Text size="none" fontSize="18" lineHeight="24" fontWeight="600">Meetings Scheduled for Me</Text>
                            <LinkButton caption="View all" onClick={ () => navigate('/meetings') } />
                        </div>

                        <ul className="rows">
                            {invitedMeetings.map((m) => {
                                const permissions = getMeetingPermissions(m);
                                return (
                                    <li key={ m.id } className="rows__item">
                                        <div className="rows__time">
                                            <Text size="none" fontSize="14" lineHeight="18" fontWeight="600">{m.start}</Text>
                                            <Text size="none" fontSize="12" lineHeight="18" color="secondary">{m.end}</Text>
                                        </div>
                                        <div className="rows__main">
                                            <div style={ { display: 'flex', alignItems: 'center', gap: '6px', marginBottom: '3px' } }>
                                                <LinkButton caption={ m.title } onClick={ () => navigate(`/meetings/${m.id}`) } />
                                                {m.attendanceMethod !== 'None' && <Badge caption={ m.attendanceMethod } size="18" color="info" fill="outline" />}
                                            </div>
                                            <Text size="none" fontSize="12" lineHeight="18" color="secondary">
                                                {roomById(m.roomId)?.name ?? 'Online'} · {m.participantIds.length} participants
                                            </Text>
                                        </div>
                                        <ParticipantStack ids={ m.participantIds } />
                                        <MeetingStatusIndicator status={ m.status } />
                                        <div className="rows__actions">
                                            {permissions.canScanQR && (m.phase === 'Entry QR Active' || m.phase === 'In Progress') && (
                                                <Button caption="Scan QR" size="30" color="primary" onClick={ () => navigate(`/meetings/${m.id}/scan`) } />
                                            )}
                                        </div>
                                    </li>
                                );
                            })}
                        </ul>
                    </Panel>
                </div>
            )}

            {/* Admin view - can see and edit all meetings */}
            {userIsAdmin && (
                <div className="mt-18">
                    <Panel background="surface-main" shadow cx="card">
                        <div className="card__head">
                            <Text size="none" fontSize="18" lineHeight="24" fontWeight="600">All Meetings</Text>
                            <LinkButton caption="View all" onClick={ () => navigate('/meetings') } />
                        </div>

                        <ul className="rows">
                            {filteredMeetings.slice(0, 5).map((m) => {
                                const permissions = getMeetingPermissions(m);
                                return (
                                    <li key={ m.id } className="rows__item">
                                        <div className="rows__time">
                                            <Text size="none" fontSize="14" lineHeight="18" fontWeight="600">{m.start}</Text>
                                            <Text size="none" fontSize="12" lineHeight="18" color="secondary">{m.end}</Text>
                                        </div>
                                        <div className="rows__main">
                                            <div style={ { display: 'flex', alignItems: 'center', gap: '6px', marginBottom: '3px' } }>
                                                <LinkButton caption={ m.title } onClick={ () => navigate(`/meetings/${m.id}`) } />
                                                {m.attendanceMethod !== 'None' && <Badge caption={ m.attendanceMethod } size="18" color="info" fill="outline" />}
                                            </div>
                                            <Text size="none" fontSize="12" lineHeight="18" color="secondary">
                                                {roomById(m.roomId)?.name ?? 'Online'} · {m.participantIds.length} participants
                                            </Text>
                                        </div>
                                        <ParticipantStack ids={ m.participantIds } />
                                        <MeetingStatusIndicator status={ m.status } />
                                        <div className="rows__actions">
                                            {permissions.canEditMeeting && (
                                                <Button caption="Edit" size="30" icon={ EditIcon } fill="outline" color="secondary" onClick={ () => navigate(`/meetings/${m.id}/edit`) } />
                                            )}
                                            {permissions.canStartMeeting && m.phase === 'Not Started' && m.status === 'Scheduled' && (
                                                <Button caption="Start" size="30" color="primary" onClick={ () => navigate(`/meetings/${m.id}?action=start`) } />
                                            )}
                                            {permissions.canViewQR && m.attendanceMethod === 'Static QR' && m.staticQRCode && (
                                                <Button caption="View QR" size="30" fill="outline" color="secondary" onClick={ () => navigate(`/meetings/${m.id}/qr/static`) } />
                                            )}
                                            {permissions.canStartQR && m.attendanceMethod === 'Dynamic QR' && m.phase === 'Started' && (
                                                <Button caption="Start Entry QR" size="30" color="primary" onClick={ () => navigate(`/meetings/${m.id}/qr/dynamic?session=entry`) } />
                                            )}
                                            {permissions.canReviewAttendance && m.attendanceMethod !== 'None' && (m.phase === 'Ended' || m.phase === 'In Progress') && (
                                                <Button caption="Review" size="30" fill="outline" color="secondary" onClick={ () => navigate(`/meetings/${m.id}/attendance/review`) } />
                                            )}
                                        </div>
                                    </li>
                                );
                            })}
                        </ul>
                    </Panel>
                </div>
            )}

            <DemoBar options={ VIEW_STATES } value={ state } onChange={ setState } />
        </AppShell>
    );
}
