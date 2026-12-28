import React, { useEffect, useState } from 'react';
import { useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { Badge, Button, Panel, Text } from '@epam/uui';
import { AppShell } from '../../ui/AppShell';
import { DemoBar, useDemoState } from '../../ui/DemoBar';
import { EmptyState } from '../../ui/States';
import { PersonCell } from '../../ui/Bits';
import { DYNAMIC_QR_STATES } from '../../screens';
import { meetingById, personById, qrSessionByMeeting } from '../../data';
import { getMeetingPermissions } from '../../utils/permissions';
import { ClockIcon, ErrorIcon } from '../../icons';

export function DynamicQRPresentation() {
    const navigate = useNavigate();
    const { id } = useParams();
    const [searchParams] = useSearchParams();
    const sessionType = searchParams.get('session') === 'exit' ? 'Exit' : 'Entry';
    const [state, setState] = useDemoState(DYNAMIC_QR_STATES);
    const [countdown, setCountdown] = useState(3);
    const [elapsed, setElapsed] = useState(0);
    const [qrCounter, setQrCounter] = useState(1);

    const meeting = meetingById(Number(id));
    const session = qrSessionByMeeting(Number(id), sessionType);

    const isActive = state === 'entry-active' || state === 'exit-active';
    const isStopped = state === 'entry-stopped' || state === 'exit-stopped';

    // QR rotation simulation - every 3 seconds
    useEffect(() => {
        if (!isActive) return;

        const countdownInterval = setInterval(() => {
            setCountdown((prev) => {
                if (prev <= 1) {
                    setQrCounter((c) => c + 1);
                    return 3;
                }
                return prev - 1;
            });
        }, 1000);

        return () => clearInterval(countdownInterval);
    }, [isActive]);

    // Session elapsed time
    useEffect(() => {
        if (!isActive) return;

        const elapsedInterval = setInterval(() => {
            setElapsed((e) => e + 1);
        }, 1000);

        return () => clearInterval(elapsedInterval);
    }, [isActive]);

    const formatElapsed = (seconds: number) => {
        const mins = Math.floor(seconds / 60);
        const secs = seconds % 60;
        return `${mins}:${String(secs).padStart(2, '0')}`;
    };

    const scannedParticipants = session?.scannedParticipants.map(personById) || [];
    const totalParticipants = meeting?.participantIds.length || 0;

    const handleStop = () => {
        if (state === 'entry-active') setState('entry-stopped');
        if (state === 'exit-active') setState('exit-stopped');
    };

    const handleBack = () => {
        navigate(`/meetings/${id}`);
    };

    if (!meeting) {
        return <AppShell><Text>Meeting not found</Text></AppShell>;
    }

    const permissions = getMeetingPermissions(meeting);
    if (!permissions.canStartQR) {
        return (
            <AppShell>
                <div style={{ padding: '24px' }}>
                    <EmptyState
                        icon={ ErrorIcon }
                        title="Access Denied"
                        description="Only the meeting host can start and control QR sessions."
                        actionLabel="Back to meeting"
                        onAction={ () => navigate(`/meetings/${id}`) }
                    />
                </div>
                <DemoBar options={ DYNAMIC_QR_STATES } value={ state } onChange={ setState } />
            </AppShell>
        );
    }

    return (
        <AppShell>
            <div className="qr-presentation">
                <div className="qr-presentation__header">
                    <div>
                        <Text size="none" fontSize="24" lineHeight="30" fontWeight="600">{meeting.title}</Text>
                        <Text size="none" fontSize="14" lineHeight="18" color="secondary">{meeting.date}, {meeting.start} - {meeting.end}</Text>
                    </div>
                    <Badge caption={ `${sessionType} Session` } size="36" color={ isActive ? 'success' : 'neutral' } fill={ isActive ? 'solid' : 'outline' } />
                </div>

                <div className="qr-presentation__main">
                    <Panel background="surface-main" shadow cx="card">
                        <div className="qr-presentation__code">
                            {isActive ? (
                                <>
                                    <div className="qr-code qr-code--active" role="img" aria-label="Dynamic QR Code">
                                        MTG-{id}-{sessionType.toUpperCase()}-{Date.now() + qrCounter}
                                    </div>
                                    <div style={ { display: 'flex', alignItems: 'center', gap: '6px' } }>
                                        <ClockIcon />
                                        <Text size="none" fontSize="14" lineHeight="18" color="secondary">
                                            Rotates in {countdown}s
                                        </Text>
                                    </div>
                                </>
                            ) : (
                                <>
                                    <div className="qr-code" role="img" aria-label="QR Session Stopped">
                                        SESSION STOPPED
                                    </div>
                                    <Text size="none" fontSize="14" lineHeight="18" color="secondary">
                                        QR sharing has been stopped
                                    </Text>
                                </>
                            )}
                        </div>
                    </Panel>
                </div>

                <div className="qr-presentation__sidebar">
                    <Panel background="surface-main" shadow cx="card">
                        <div className="card__body">
                            <div className="metric">
                                <Text size="none" fontSize="12" lineHeight="18" color="secondary">Session time</Text>
                                <Text size="none" fontSize="20" lineHeight="24" fontWeight="600">{formatElapsed(elapsed)}</Text>
                            </div>

                            <div className="metric">
                                <Text size="none" fontSize="12" lineHeight="18" color="secondary">Successful scans</Text>
                                <Text size="none" fontSize="20" lineHeight="24" fontWeight="600">
                                    {scannedParticipants.length} / {totalParticipants}
                                </Text>
                            </div>

                            {scannedParticipants.length > 0 && (
                                <>
                                    <Text size="none" fontSize="14" lineHeight="18" fontWeight="600" cx="mt-18">Recent scans</Text>
                                    <ul className="rows">
                                        {scannedParticipants.map((p, idx) => (
                                            <li key={ p.id } className="rows__item">
                                                <PersonCell person={ p } showEmail={ false } />
                                                <Text size="none" fontSize="12" lineHeight="18" color="success">
                                                    {meeting.start}
                                                </Text>
                                            </li>
                                        ))}
                                    </ul>
                                </>
                            )}

                            {scannedParticipants.length === 0 && (
                                <Text size="none" fontSize="14" lineHeight="18" color="secondary" cx="mt-18">
                                    No scans yet. Waiting for participants...
                                </Text>
                            )}

                            <div className="form-actions form-actions--end" style={ { marginTop: '18px' } }>
                                {isActive ? (
                                    <Button caption="Stop QR Sharing" color="critical" onClick={ handleStop } />
                                ) : (
                                    <Button caption="Back to Meeting" color="primary" onClick={ handleBack } />
                                )}
                            </div>
                        </div>
                    </Panel>
                </div>
            </div>

            <DemoBar options={ DYNAMIC_QR_STATES } value={ state } onChange={ setState } />
        </AppShell>
    );
}
