import React, { useMemo, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { DataColumnProps, DataSourceState, useArrayDataSource } from '@epam/uui-core';
import { Button, DataTable, Dropdown, DropdownMenuBody, DropdownMenuButton, ErrorAlert, IconButton, Panel, RadioGroup, StatusIndicator, SuccessAlert, Text, TextArea, WarningAlert } from '@epam/uui';
import { AppShell } from '../../ui/AppShell';
import { PageHeader } from '../../ui/PageHeader';
import { DemoBar, useDemoState } from '../../ui/DemoBar';
import { Dialog } from '../../ui/Dialog';
import { Field, FormActions, SubmitButton } from '../../ui/FormKit';
import { EmptyState, SkeletonRows } from '../../ui/States';
import { PersonCell } from '../../ui/Bits';
import { ATTENDANCE_REVIEW_STATES } from '../../screens';
import { AttendanceRecord, AttendanceStatus, meetingById, attendanceRecordsByMeeting, personById } from '../../data';
import { getMeetingPermissions } from '../../utils/permissions';
import { CalendarIcon, CheckIcon, CloseIcon, EditIcon, ErrorIcon, MoreIcon } from '../../icons';

type Tone = 'neutral' | 'info' | 'success' | 'warning' | 'critical';

const attendanceTone: Record<AttendanceStatus, Tone> = {
    'Present': 'success',
    'Absent': 'critical',
    'Needs Review': 'warning',
    'Not Marked': 'neutral',
};

const validationTone: Record<string, Tone> = {
    'Valid': 'success',
    'Different Location': 'warning',
    'Permission Denied': 'critical',
    'Location Unavailable': 'warning',
    'Invalid QR': 'critical',
    'Expired QR': 'critical',
    'Already Scanned': 'warning',
    'Window Closed': 'critical',
};

export function AttendanceReview() {
    const navigate = useNavigate();
    const { id } = useParams();
    const [state, setState] = useDemoState(ATTENDANCE_REVIEW_STATES);
    const [tableState, setTableState] = useState<DataSourceState<Record<string, any>, number>>({});
    const [reviewingRecord, setReviewingRecord] = useState<AttendanceRecord | null>(null);
    const [manualStatus, setManualStatus] = useState<AttendanceStatus>('Present');
    const [manualReason, setManualReason] = useState('');

    const meeting = meetingById(Number(id));
    const records = useMemo(() => attendanceRecordsByMeeting(Number(id)), [id]);

    const dataSource = useArrayDataSource<AttendanceRecord, number, Record<string, any>>(
        { items: records, getId: (r) => r.participantId },
        [records]
    );

    const view = dataSource.useView(tableState, setTableState, {});

    const needsReviewCount = records.filter((r) => r.attendanceStatus === 'Needs Review').length;
    const presentCount = records.filter((r) => r.attendanceStatus === 'Present').length;
    const totalCount = records.length;

    const formatScanTime = (scan: any) => {
        if (!scan) return '—';
        const time = new Date(scan.scannedAt).toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' });
        return time;
    };

    const handleReview = (record: AttendanceRecord) => {
        setReviewingRecord(record);
        setManualStatus(record.attendanceStatus === 'Needs Review' ? 'Present' : record.attendanceStatus);
        setManualReason('');
        setState('reviewing');
    };

    const handleSaveOverride = () => {
        setReviewingRecord(null);
        setState('review-needed');
    };

    const handleFinalize = () => {
        setState('finalizing');
        setTimeout(() => setState('finalized'), 2000);
    };

    const columns: DataColumnProps<AttendanceRecord>[] = useMemo(() => [
        {
            key: 'participant',
            caption: 'Participant',
            width: 240,
            grow: 1,
            fix: 'left',
            alignSelf: 'center',
            render: (r) => <PersonCell person={ personById(r.participantId) } showEmail={ false } />,
        },
        {
            key: 'entry',
            caption: 'Entry scan',
            width: 120,
            alignSelf: 'center',
            render: (r) => (
                <div className="cell-stack">
                    <Text size="none" fontSize="14" lineHeight="18" fontWeight="600">
                        {formatScanTime(r.entryScan)}
                    </Text>
                    {r.entryScan && (
                        <Text size="none" fontSize="12" lineHeight="18" color="secondary">
                            {r.entryScan.validationStatus}
                        </Text>
                    )}
                </div>
            ),
        },
        {
            key: 'exit',
            caption: 'Exit scan',
            width: 120,
            alignSelf: 'center',
            render: (r) => (
                <div className="cell-stack">
                    <Text size="none" fontSize="14" lineHeight="18" fontWeight="600">
                        {formatScanTime(r.exitScan)}
                    </Text>
                    {r.exitScan && (
                        <Text size="none" fontSize="12" lineHeight="18" color="secondary">
                            {r.exitScan.validationStatus}
                        </Text>
                    )}
                </div>
            ),
        },
        {
            key: 'validation',
            caption: 'Validation',
            width: 160,
            alignSelf: 'center',
            render: (r) => r.validationStatus ? (
                <StatusIndicator
                    caption={ r.validationStatus }
                    color={ validationTone[r.validationStatus] || 'neutral' }
                    size="24"
                    fill="outline"
                />
            ) : <Text size="none" fontSize="14" lineHeight="18" color="tertiary">—</Text>,
        },
        {
            key: 'status',
            caption: 'Attendance',
            width: 140,
            alignSelf: 'center',
            render: (r) => (
                <StatusIndicator
                    caption={ r.attendanceStatus }
                    color={ attendanceTone[r.attendanceStatus] }
                    size="24"
                    fill={ r.attendanceStatus === 'Present' ? 'solid' : 'outline' }
                />
            ),
        },
        {
            key: 'actions',
            width: 54,
            fix: 'right',
            alignSelf: 'center',
            allowResizing: false,
            render: (r) => (
                <Dropdown
                    placement="bottom-end"
                    renderTarget={ (p) => <IconButton icon={ MoreIcon } color="secondary" rawProps={ { 'aria-label': 'Actions' } } { ...p } /> }
                    renderBody={ (p) => (
                        <DropdownMenuBody { ...p }>
                            <DropdownMenuButton caption="Mark as Present" icon={ CheckIcon } onClick={ () => handleReview(r) } />
                            <DropdownMenuButton caption="Mark as Absent" icon={ CloseIcon } onClick={ () => handleReview(r) } />
                            <DropdownMenuButton caption="View details" icon={ EditIcon } onClick={ () => handleReview(r) } />
                        </DropdownMenuBody>
                    ) }
                />
            ),
        },
    ], []);

    if (!meeting) {
        return <AppShell><Text>Meeting not found</Text></AppShell>;
    }

    const permissions = getMeetingPermissions(meeting);
    if (!permissions.canReviewAttendance) {
        return (
            <AppShell>
                <PageHeader
                    title="Access Denied"
                    backTo={ { label: 'Meeting details', path: `/meetings/${id}` } }
                />
                <EmptyState
                    icon={ ErrorIcon }
                    title="Access Denied"
                    description="Only the meeting host can review and finalize attendance records."
                    actionLabel="Back to meeting"
                    onAction={ () => navigate(`/meetings/${id}`) }
                />
                <DemoBar options={ ATTENDANCE_REVIEW_STATES } value={ state } onChange={ setState } />
            </AppShell>
        );
    }

    if (state === 'loading') {
        return (
            <AppShell>
                <PageHeader
                    title={ meeting.title }
                    subtitle="Attendance Review"
                    backTo={ { label: 'Meeting details', path: `/meetings/${id}` } }
                />
                <Panel background="surface-main" shadow cx="card">
                    <SkeletonRows rows={ 6 } cols={ 6 } />
                </Panel>
                <DemoBar options={ ATTENDANCE_REVIEW_STATES } value={ state } onChange={ setState } />
            </AppShell>
        );
    }

    if (state === 'finalized') {
        return (
            <AppShell>
                <PageHeader
                    title={ meeting.title }
                    subtitle="Attendance Review"
                    backTo={ { label: 'Meeting details', path: `/meetings/${id}` } }
                />
                <SuccessAlert>
                    <Text size="none" fontSize="14" lineHeight="18">
                        Attendance has been finalized. {presentCount} of {totalCount} participants marked as Present.
                    </Text>
                </SuccessAlert>
                <EmptyState
                    icon={ CheckIcon }
                    title="Attendance finalized"
                    description="All attendance records have been reviewed and finalized. Participants have been notified of their attendance status."
                    actionLabel="Back to meeting"
                    onAction={ () => navigate(`/meetings/${id}`) }
                    compact
                />
                <DemoBar options={ ATTENDANCE_REVIEW_STATES } value={ state } onChange={ setState } />
            </AppShell>
        );
    }

    return (
        <AppShell>
            <PageHeader
                title={ meeting.title }
                subtitle="Attendance Review"
                backTo={ { label: 'Meeting details', path: `/meetings/${id}` } }
            />

            {needsReviewCount > 0 && state === 'review-needed' && (
                <WarningAlert>
                    <Text size="none" fontSize="14" lineHeight="18">
                        {needsReviewCount} participant{needsReviewCount > 1 ? 's' : ''} need{needsReviewCount === 1 ? 's' : ''} review. Mark them as Present or Absent with a reason before finalizing.
                    </Text>
                </WarningAlert>
            )}

            <Panel background="surface-main" shadow cx="card">
                <div className="card__head">
                    <Text size="none" fontSize="18" lineHeight="24" fontWeight="600">Attendance Records</Text>
                    <Text size="none" fontSize="14" lineHeight="18" color="secondary">
                        {presentCount} / {totalCount} present
                    </Text>
                </div>

                <div className="table-wrap" style={ { height: records.length * 48 + 60 } }>
                    <DataTable
                        { ...view.getListProps() }
                        getRows={ view.getVisibleRows }
                        value={ tableState }
                        onValueChange={ setTableState }
                        columns={ columns }
                        headerTextCase="upper"
                        size="48"
                        border={ false }
                        showColumnsConfig={ false }
                    />
                </div>

                <div className="table-foot">
                    <Text size="none" fontSize="14" lineHeight="18" color="secondary">
                        Showing {records.length} of {records.length}
                    </Text>
                    <Button
                        caption="Finalize Attendance"
                        color="primary"
                        isDisabled={ needsReviewCount > 0 || state === 'finalizing' }
                        onClick={ handleFinalize }
                    />
                </div>
            </Panel>

            {state === 'reviewing' && reviewingRecord && (
                <Dialog
                    title="Update attendance"
                    onClose={ () => { setReviewingRecord(null); setState('review-needed'); } }
                    footer={
                        <FormActions align="end">
                            <Button caption="Cancel" fill="outline" color="secondary" onClick={ () => { setReviewingRecord(null); setState('review-needed'); } } />
                            <SubmitButton
                                caption="Save"
                                onClick={ handleSaveOverride }
                                isDisabled={ !manualReason.trim() }
                            />
                        </FormActions>
                    }
                >
                    <div className="stack">
                        <PersonCell person={ personById(reviewingRecord.participantId) } />

                        <div className="detail-grid">
                            <div>
                                <Text size="none" fontSize="12" lineHeight="18" color="secondary">Entry scan</Text>
                                <Text size="none" fontSize="14" lineHeight="18">
                                    {formatScanTime(reviewingRecord.entryScan)}
                                </Text>
                            </div>
                            <div>
                                <Text size="none" fontSize="12" lineHeight="18" color="secondary">Exit scan</Text>
                                <Text size="none" fontSize="14" lineHeight="18">
                                    {formatScanTime(reviewingRecord.exitScan)}
                                </Text>
                            </div>
                        </div>

                        {reviewingRecord.validationStatus && (
                            <WarningAlert>
                                <Text size="none" fontSize="14" lineHeight="18">
                                    Validation issue: {reviewingRecord.validationStatus}
                                </Text>
                            </WarningAlert>
                        )}

                        <Field label="Attendance status" required>
                            <RadioGroup
                                items={ [
                                    { id: 'Present', name: 'Present - Participant attended the meeting' },
                                    { id: 'Absent', name: 'Absent - Participant did not attend' },
                                ] }
                                value={ manualStatus }
                                onValueChange={ (v) => setManualStatus(v as AttendanceStatus) }
                                direction="vertical"
                            />
                        </Field>

                        <Field
                            label="Reason"
                            required
                            hint="Explain why you're overriding the automatic status"
                            error={ !manualReason.trim() ? 'Reason is required for manual override' : undefined }
                        >
                            <TextArea
                                value={ manualReason }
                                onValueChange={ setManualReason }
                                rows={ 3 }
                                placeholder="e.g., Left early due to emergency"
                            />
                        </Field>
                    </div>
                </Dialog>
            )}

            <DemoBar options={ ATTENDANCE_REVIEW_STATES } value={ state } onChange={ setState } />
        </AppShell>
    );
}
