import React from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { Button, ErrorAlert, Panel, SuccessAlert, Text, WarningAlert } from '@epam/uui';
import { AppShell } from '../../ui/AppShell';
import { PageHeader } from '../../ui/PageHeader';
import { DemoBar, useDemoState } from '../../ui/DemoBar';
import { EmptyState, SectionSpinner } from '../../ui/States';
import { SCAN_QR_STATES } from '../../screens';
import { meetingById } from '../../data';
import { getMeetingPermissions } from '../../utils/permissions';
import { CalendarIcon, CheckIcon, ClockIcon, ErrorIcon, LocationIcon, SearchIcon } from '../../icons';

export function ScanQR() {
    const navigate = useNavigate();
    const { id } = useParams();
    const [state, setState] = useDemoState(SCAN_QR_STATES);
    const meeting = meetingById(Number(id));

    if (!meeting) {
        return (
            <AppShell>
                <PageHeader title="Meeting not found" />
                <Text>The meeting you're trying to scan for doesn't exist.</Text>
            </AppShell>
        );
    }

    const permissions = getMeetingPermissions(meeting);
    if (!permissions.canScanQR) {
        return (
            <AppShell>
                <PageHeader
                    title="Access Denied"
                    backTo={ { label: 'Dashboard', path: '/dashboard' } }
                />
                <div style={{ maxWidth: '640px', margin: '0 auto' }}>
                    <EmptyState
                        icon={ ErrorIcon }
                        title="Access Denied"
                        description="Only meeting participants can scan QR codes for attendance."
                        actionLabel="Back to dashboard"
                        onAction={ () => navigate('/dashboard') }
                    />
                </div>
                <DemoBar options={ SCAN_QR_STATES } value={ state } onChange={ setState } />
            </AppShell>
        );
    }

    const renderContent = () => {
        switch (state) {
            case 'ready':
                return (
                    <EmptyState
                        icon={ SearchIcon }
                        title="Ready to scan QR code"
                        description="Position your camera over the QR code displayed by the meeting organizer to mark your attendance."
                        actionLabel="Start scanning"
                        onAction={ () => setState('scanning') }
                        compact
                    />
                );

            case 'scanning':
                return <SectionSpinner label="Scanning QR code..." />;

            case 'validating':
                return <SectionSpinner label="Validating attendance..." />;

            case 'entry-recorded':
                return (
                    <div className="state state--compact">
                        <SuccessAlert>
                            <div style={ { display: 'flex', alignItems: 'center', gap: '12px' } }>
                                <ClockIcon />
                                <Text size="none" fontSize="14" lineHeight="18">
                                    Entry recorded at {meeting.start}
                                </Text>
                            </div>
                        </SuccessAlert>
                        <Text size="none" fontSize="14" lineHeight="18" color="secondary">
                            Your entry has been recorded. Wait for the organizer to start the exit QR session at the end of the meeting.
                        </Text>
                        <Button caption="Back to meeting" color="primary" onClick={ () => navigate(`/meetings/${id}`) } />
                    </div>
                );

            case 'exit-recorded':
                return (
                    <div className="state state--compact">
                        <SuccessAlert>
                            <div style={ { display: 'flex', alignItems: 'center', gap: '12px' } }>
                                <ClockIcon />
                                <Text size="none" fontSize="14" lineHeight="18">
                                    Exit recorded at {meeting.end}
                                </Text>
                            </div>
                        </SuccessAlert>
                        <Text size="none" fontSize="14" lineHeight="18" color="secondary">
                            Your exit has been recorded. The organizer will finalize attendance shortly.
                        </Text>
                        <Button caption="Back to meeting" color="primary" onClick={ () => navigate(`/meetings/${id}`) } />
                    </div>
                );

            case 'present':
                return (
                    <div className="state state--compact">
                        <div className="state__art">
                            <CheckIcon />
                        </div>
                        <div className="state__text">
                            <Text size="none" fontSize="20" lineHeight="24" fontWeight="600">Attendance recorded</Text>
                            <Text size="none" fontSize="14" lineHeight="18" color="secondary">
                                Your attendance has been successfully marked as Present.
                            </Text>
                        </div>
                        <Button caption="Back to dashboard" color="primary" onClick={ () => navigate('/dashboard') } />
                    </div>
                );

            case 'expired':
                return (
                    <div className="state state--compact">
                        <ErrorAlert>
                            <Text size="none" fontSize="14" lineHeight="18">
                                This QR code has expired. Ask the meeting organizer to generate a new code.
                            </Text>
                        </ErrorAlert>
                        <Button caption="Back to meeting" fill="outline" color="secondary" onClick={ () => navigate(`/meetings/${id}`) } />
                    </div>
                );

            case 'invalid':
                return (
                    <div className="state state--compact">
                        <ErrorAlert>
                            <Text size="none" fontSize="14" lineHeight="18">
                                Invalid QR code. Please scan the correct code displayed by the organizer.
                            </Text>
                        </ErrorAlert>
                        <Button caption="Try again" color="primary" onClick={ () => setState('ready') } />
                    </div>
                );

            case 'already-scanned':
                return (
                    <div className="state state--compact">
                        <WarningAlert>
                            <Text size="none" fontSize="14" lineHeight="18">
                                You have already scanned for entry. Wait for the exit QR session to open.
                            </Text>
                        </WarningAlert>
                        <Button caption="Back to meeting" fill="outline" color="secondary" onClick={ () => navigate(`/meetings/${id}`) } />
                    </div>
                );

            case 'window-closed':
                return (
                    <div className="state state--compact">
                        <ErrorAlert>
                            <div style={ { display: 'flex', flexDirection: 'column', gap: '6px' } }>
                                <Text size="none" fontSize="14" lineHeight="18">
                                    The attendance window has closed.
                                </Text>
                                <Text size="none" fontSize="12" lineHeight="18" color="secondary">
                                    You can only scan within {meeting.attendanceConfig?.windowMinutes} minutes of the meeting start time.
                                </Text>
                            </div>
                        </ErrorAlert>
                        <Button caption="Back to meeting" fill="outline" color="secondary" onClick={ () => navigate(`/meetings/${id}`) } />
                    </div>
                );

            case 'location-denied':
                return (
                    <div className="state state--compact">
                        <ErrorAlert>
                            <div style={ { display: 'flex', flexDirection: 'column', gap: '6px' } }>
                                <div style={ { display: 'flex', alignItems: 'center', gap: '12px' } }>
                                    <LocationIcon />
                                    <Text size="none" fontSize="14" lineHeight="18" fontWeight="600">
                                        Location permission denied
                                    </Text>
                                </div>
                                <Text size="none" fontSize="14" lineHeight="18">
                                    This meeting requires location validation. Enable location permissions in your browser settings to continue.
                                </Text>
                            </div>
                        </ErrorAlert>
                        <div style={ { display: 'flex', gap: '12px' } }>
                            <Button caption="Retry" color="primary" onClick={ () => setState('ready') } />
                            <Button caption="Cancel" fill="outline" color="secondary" onClick={ () => navigate(`/meetings/${id}`) } />
                        </div>
                    </div>
                );

            case 'different-location':
                return (
                    <div className="state state--compact">
                        <WarningAlert>
                            <div style={ { display: 'flex', flexDirection: 'column', gap: '6px' } }>
                                <div style={ { display: 'flex', alignItems: 'center', gap: '12px' } }>
                                    <LocationIcon />
                                    <Text size="none" fontSize="14" lineHeight="18" fontWeight="600">
                                        Location validation failed
                                    </Text>
                                </div>
                                <Text size="none" fontSize="14" lineHeight="18">
                                    You appear to be outside the meeting building. Your attendance has been flagged for host review.
                                </Text>
                                <Text size="none" fontSize="12" lineHeight="18" color="secondary">
                                    Expected location: {meeting.attendanceConfig?.buildingId}
                                </Text>
                            </div>
                        </WarningAlert>
                        <Button caption="Understood" color="primary" onClick={ () => navigate(`/meetings/${id}`) } />
                    </div>
                );

            case 'needs-review':
                return (
                    <div className="state state--compact">
                        <WarningAlert>
                            <div style={ { display: 'flex', flexDirection: 'column', gap: '6px' } }>
                                <Text size="none" fontSize="14" lineHeight="18" fontWeight="600">
                                    Attendance requires host review
                                </Text>
                                <Text size="none" fontSize="14" lineHeight="18">
                                    Your scan was recorded but requires manual review by the meeting organizer. You'll be notified once your attendance is confirmed.
                                </Text>
                            </div>
                        </WarningAlert>
                        <Button caption="Back to dashboard" color="primary" onClick={ () => navigate('/dashboard') } />
                    </div>
                );

            default:
                return null;
        }
    };

    return (
        <AppShell>
            <PageHeader
                title={ meeting.title }
                subtitle="Scan QR code for attendance"
                backTo={ { label: 'Meeting details', path: `/meetings/${id}` } }
            />

            <div style={ { maxWidth: '640px', margin: '0 auto' } }>
                <Panel background="surface-main" shadow cx="card">
                    <div className="card__body card__body--lg">
                        <div className="detail-grid">
                            <div className="summary">
                                <CalendarIcon />
                                <div>
                                    <Text size="none" fontSize="12" lineHeight="18" color="secondary">Meeting time</Text>
                                    <Text size="none" fontSize="14" lineHeight="18">{meeting.date}</Text>
                                    <Text size="none" fontSize="14" lineHeight="18">{meeting.start} - {meeting.end}</Text>
                                </div>
                            </div>
                            <div className="summary">
                                <LocationIcon />
                                <div>
                                    <Text size="none" fontSize="12" lineHeight="18" color="secondary">Attendance method</Text>
                                    <Text size="none" fontSize="14" lineHeight="18">{meeting.attendanceMethod}</Text>
                                </div>
                            </div>
                        </div>

                        {renderContent()}
                    </div>
                </Panel>
            </div>

            <DemoBar options={ SCAN_QR_STATES } value={ state } onChange={ setState } />
        </AppShell>
    );
}
