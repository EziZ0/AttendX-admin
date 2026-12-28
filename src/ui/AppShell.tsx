import React from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { Badge, DropdownMenuBody, DropdownMenuButton, DropdownMenuSplitter, FlexSpacer, MainMenu, MainMenuAvatar, MainMenuButton, MainMenuIcon, Burger, BurgerButton, Text } from '@epam/uui';
import { Dropdown } from '@epam/uui-components';
import type { AdaptiveItemProps } from '@epam/uui-components';
import { avatarUrl, CURRENT_USER } from '../data';
import { CalendarIcon, HelpIcon, LockIcon, PersonIcon } from '../icons';

interface NavLink { id: string; caption: string; path: string }

const links: NavLink[] = [
    { id: 'dashboard', caption: 'Dashboard', path: '/dashboard' },
    { id: 'meetings', caption: 'Meetings', path: '/meetings' },
    { id: 'rooms', caption: 'Rooms', path: '/rooms' },
];

export function AppShell({ children }: { children: React.ReactNode }) {
    const navigate = useNavigate();
    const { pathname } = useLocation();
    const userName = CURRENT_USER.name;
    const userRole = CURRENT_USER.role;

    const isActive = (l: NavLink) => (l.path === '/dashboard' ? pathname === l.path : pathname.startsWith(l.path));

    const items: AdaptiveItemProps<{ caption?: string }>[] = [
        {
            id: 'burger',
            priority: 100,
            collapsedContainer: true,
            render: (item, hidden = []) => (
                <Burger key={ item.id } renderBurgerContent={ (p) => (
                    <>
                        {hidden.filter((h) => h.caption).map((h) => (
                            <BurgerButton key={ h.id } caption={ h.caption } onClick={ () => { navigate(links.find((l) => l.id === h.id)!.path); p.onClose?.(); } } />
                        ))}
                    </>
                ) } />
            ),
        },
        {
            id: 'brand',
            priority: 99,
            render: (p) => (
                <button key={ p.id } type="button" className="brand" onClick={ () => navigate('/') } aria-label="Meetings Portal home">
                    <span className="brand__mark"><CalendarIcon /></span>
                    <Text size="none" fontSize="18" lineHeight="24" fontWeight="600" color="white">Meetings Portal</Text>
                </button>
            ),
        },
        ...links.map((l, i): AdaptiveItemProps<{ caption?: string }> => ({
            id: l.id,
            priority: 10 - i,
            caption: l.caption,
            render: (p) => <MainMenuButton key={ p.id } caption={ l.caption } isLinkActive={ isActive(l) } onClick={ () => navigate(l.path) } />,
        })),
        { id: 'spacer', priority: 100, render: (p) => <FlexSpacer key={ p.id } /> },
        { id: 'help', priority: 1, render: (p) => <MainMenuIcon key={ p.id } icon={ HelpIcon } rawProps={ { 'aria-label': 'Help' } } onClick={ () => {} } /> },
        {
            id: 'avatar',
            priority: 2,
            render: (p) => (
                <Dropdown
                    key={ p.id }
                    renderTarget={ (props) => <MainMenuAvatar avatarUrl={ avatarUrl(userName) } rawProps={ { 'aria-label': `${userName} account menu` } } isDropdown { ...props } /> }
                    renderBody={ (props) => (
                        <DropdownMenuBody { ...props }>
                            <div style={ { padding: '12px 18px', borderBottom: '1px solid var(--uui-divider-light)' } }>
                                <div style={ { display: 'flex', alignItems: 'center', gap: '6px', marginBottom: '6px' } }>
                                    <PersonIcon />
                                    <Text size="none" fontSize="14" lineHeight="18" fontWeight="600">{ userName }</Text>
                                </div>
                                <Badge caption={ userRole } size="18" color={ userRole === 'Admin' ? 'warning' : 'info' } fill="outline" />
                            </div>
                            <DropdownMenuButton caption="Prototype index" onClick={ () => navigate('/') } />
                            <DropdownMenuSplitter />
                            <DropdownMenuButton caption="Sign out" icon={ LockIcon } onClick={ () => navigate('/auth/sign-in') } />
                        </DropdownMenuBody>
                    ) }
                    placement="bottom-end"
                />
            ),
        },
    ];

    return (
        <div className="shell">
            <MainMenu items={ items } />
            <main className="page">{children}</main>
        </div>
    );
}
