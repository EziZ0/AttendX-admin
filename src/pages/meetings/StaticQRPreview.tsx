import React from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { Button, Panel, Text } from '@epam/uui';
import { AppShell } from '../../ui/AppShell';
import { PageHeader } from '../../ui/PageHeader';
import { DemoBar, useDemoState } from '../../ui/DemoBar';
import { EmptyState, ErrorState } from '../../ui/States';
import { STATIC_QR_STATES } from '../../screens';
import { meetingById, buildingById } from '../../data';
import { getMeetingPermissions } from '../../utils/permissions';
import { CalendarIcon, ClockIcon, DownloadIcon, ErrorIcon, LocationIcon } from '../../icons';

export function StaticQRPreview() {
    const navigate = useNavigate();
    const { id } = useParams();
    const [state, setState] = useDemoState(STATIC_QR_STATES);
    const meeting = meetingById(Number(id));

    if (!meeting) {
        return (
            <AppShell>
                <PageHeader title="Meeting not found" backTo={ { label: 'Dashboard', path: '/dashboard' } } />
                <ErrorState icon={ ErrorIcon } title="Meeting not found" description="The meeting you're looking for doesn't exist or has been deleted." />
            </AppShell>
        );
    }

    const permissions = getMeetingPermissions(meeting);
    if (!permissions.canViewQR) {
        return (
            <AppShell>
                <PageHeader
                    title="Access Denied"
                    backTo={ { label: 'Meeting details', path: `/meetings/${id}` } }
                />
                <EmptyState
                    icon={ ErrorIcon }
                    title="Access Denied"
                    description="Only the meeting host can view the attendance QR code."
                    actionLabel="Back to meeting"
                    onAction={ () => navigate(`/meetings/${id}`) }
                />
                <DemoBar options={ STATIC_QR_STATES } value={ state } onChange={ setState } />
            </AppShell>
        );
    }

    const building = buildingById(meeting.attendanceConfig?.buildingId);

    if (state === 'not-ready') {
        return (
            <AppShell>
                <PageHeader
                    title={ meeting.title }
                    subtitle="Static QR Code"
                    backTo={ { label: 'Meeting details', path: `/meetings/${id}` } }
                />
                <EmptyState
                    icon={ ClockIcon }
                    title="QR code not ready yet"
                    description="The attendance QR code will be available 30 minutes before the scheduled meeting time."
                    actionLabel="Back to meeting"
                    onAction={ () => navigate(`/meetings/${id}`) }
                />
                <DemoBar options={ STATIC_QR_STATES } value={ state } onChange={ setState } />
            </AppShell>
        );
    }

    if (state === 'expired') {
        return (
            <AppShell>
                <PageHeader
                    title={ meeting.title }
                    subtitle="Static QR Code"
                    backTo={ { label: 'Meeting details', path: `/meetings/${id}` } }
                />
                <EmptyState
                    icon={ ErrorIcon }
                    title="QR code expired"
                    description={ `The attendance window closed at ${meeting.end}. Participants can no longer scan this code.` }
                    actionLabel="Review attendance"
                    onAction={ () => navigate(`/meetings/${id}/attendance/review`) }
                    secondaryLabel="Back to meeting"
                    onSecondary={ () => navigate(`/meetings/${id}`) }
                />
                <DemoBar options={ STATIC_QR_STATES } value={ state } onChange={ setState } />
            </AppShell>
        );
    }

    return (
        <AppShell>
            <PageHeader
                title={ meeting.title }
                subtitle="Static QR Code"
                backTo={ { label: 'Meeting details', path: `/meetings/${id}` } }
            />

            <div className="grid grid--main">
                <div className="stack">
                    <Panel background="surface-main" shadow cx="card">
                        <div className="card__body card__body--lg">
                            <Text size="none" fontSize="18" lineHeight="24" fontWeight="600">QR Code for Attendance</Text>
                            <Text size="none" fontSize="14" lineHeight="18" color="secondary">
                                Share this QR code with participants. They can scan it once during the attendance window to mark their presence.
                            </Text>

                            <div className="qr-presentation__code">
                                <div className="qr-code" role="img" aria-label="Static QR Code for meeting attendance">
                                    {meeting.staticQRCode || 'QR-CODE-PLACEHOLDER'}
                                </div>
                            </div>

                            <div className="form-actions form-actions--end">
                                <Button caption="Download QR" icon={ DownloadIcon } fill="outline" color="secondary" onClick={ () => {} } />
                                <Button caption="Copy link" fill="outline" color="secondary" onClick={ () => {} } />
                                <Button caption="Share" color="primary" onClick={ () => {} } />
                            </div>
                        </div>
                    </Panel>
                </div>

                <aside className="stack">
                    <Panel background="surface-main" shadow cx="card">
                        <div className="card__body">
                            <Text size="none" fontSize="18" lineHeight="24" fontWeight="600">Attendance Configuration</Text>

                            <div className="summary">
                                <CalendarIcon />
                                <div>
                                    <Text size="none" fontSize="12" lineHeight="18" color="secondary">Meeting time</Text>
                                    <Text size="none" fontSize="14" lineHeight="18">{meeting.date}</Text>
                                    <Text size="none" fontSize="14" lineHeight="18">{meeting.start} - {meeting.end}</Text>
                                </div>
                            </div>

                            <div className="summary">
                                <ClockIcon />
                                <div>
                                    <Text size="none" fontSize="12" lineHeight="18" color="secondary">Attendance window</Text>
                                    <Text size="none" fontSize="14" lineHeight="18">
                                        {meeting.attendanceConfig?.windowMinutes} minutes before/after start time
                                    </Text>
                                </div>
                            </div>

                            <div className="summary">
                                <LocationIcon />
                                <div>
                                    <Text size="none" fontSize="12" lineHeight="18" color="secondary">Location validation</Text>
                                    <Text size="none" fontSize="14" lineHeight="18">
                                        {building?.name || 'Unknown building'}
                                    </Text>
                                    <Text size="none" fontSize="12" lineHeight="18" color="secondary">
                                        Within {meeting.attendanceConfig?.buildingRadius}m radius
                                    </Text>
                                </div>
                            </div>
                        </div>
                    </Panel>

                    <Panel background="surface-main" shadow cx="card">
                        <div className="card__body">
                            <Text size="none" fontSize="16" lineHeight="24" fontWeight="600">Instructions</Text>
                            <ol style={ { paddingLeft: '20px', margin: 0, display: 'flex', flexDirection: 'column', gap: '6px' } }>
                                <li>
                                    <Text size="none" fontSize="14" lineHeight="18">Share this QR code before the meeting starts</Text>
                                </li>
                                <li>
                                    <Text size="none" fontSize="14" lineHeight="18">Participants scan once during the attendance window</Text>
                                </li>
                                <li>
                                    <Text size="none" fontSize="14" lineHeight="18">Location is validated automatically</Text>
                                </li>
                                <li>
                                    <Text size="none" fontSize="14" lineHeight="18">Review any exceptions after the meeting</Text>
                                </li>
                            </ol>
                        </div>
                    </Panel>
                </aside>
            </div>

            <DemoBar options={ STATIC_QR_STATES } value={ state } onChange={ setState } />
        </AppShell>
    );
}
