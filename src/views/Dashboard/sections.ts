import {
  CardViewIcon,
  CogIcon,
  CommunityIcon,
  HelpIcon,
  HistoryIcon,
  ListViewIcon,
  LogoIcon,
  LogoRoundIcon,
  OpenNewIcon,
  PencilIcon,
  TimerIcon,
} from '@plantswap/uikit'

export interface DashboardLink {
  title: string
  icon: typeof PencilIcon
  /** Under `/dashboard/`. */
  path: string
}

/** The links one access opens: its pages, then its shortcuts to create something. */
interface AccessLinks {
  access: string
  main: DashboardLink[]
  footer: DashboardLink[]
}

const link = (title: string, icon: typeof PencilIcon, path: string): DashboardLink => ({ title, icon, path })

/** Every card of the dashboard. Only the pages listed in `entities` exist so far. */
export const DASHBOARD_SECTIONS: { header: string; links: AccessLinks[] }[] = [
  {
    header: 'Bookings & Calendar',
    links: [
      {
        access: 'dashboard-booking',
        main: [link('Booking List', TimerIcon, 'bookings'), link('Calendar Events', HistoryIcon, 'calendarEvents')],
        footer: [
          link('Add a reservation', OpenNewIcon, 'bookings/create'),
          link('Add a event', OpenNewIcon, 'calendarEvents/create'),
        ],
      },
    ],
  },
  {
    header: 'Users',
    links: [
      {
        access: 'dashboard-users',
        main: [link('Users List', LogoIcon, 'users')],
        footer: [link('Add/Invite a user', LogoIcon, 'users/create')],
      },
      {
        access: 'dashboard-usersAccess',
        main: [link('Users Access', PencilIcon, 'usersAccess')],
        footer: [link('Give User Access', PencilIcon, 'usersAccess/create')],
      },
      {
        access: 'dashboard-usersType',
        main: [link('Users Type', PencilIcon, 'usersType')],
        footer: [link('Create User Type', PencilIcon, 'usersType/create')],
      },
      {
        access: 'dashboard-usernames',
        main: [link('Usernames List', CommunityIcon, 'usernames')],
        footer: [link('Reserve/Block a username', PencilIcon, 'usernames/create')],
      },
    ],
  },
  {
    header: 'Items',
    links: [
      {
        access: 'dashboard-items',
        main: [link('Items List', CardViewIcon, 'items')],
        footer: [link('Create Items', PencilIcon, 'items/create')],
      },
      {
        access: 'dashboard-itemsCategory',
        main: [link('Items Category', CardViewIcon, 'itemsCategory')],
        footer: [link('Create Item Category', PencilIcon, 'itemsCategory/create')],
      },
      {
        access: 'dashboard-itemsDivision',
        main: [link('Items Division', CardViewIcon, 'itemsDivision')],
        footer: [link('Create Item Division', PencilIcon, 'itemsDivision/create')],
      },
    ],
  },
  {
    header: 'Menu POS',
    links: [
      {
        access: 'dashboard-menuScreens',
        main: [link('Menu Screens', PencilIcon, 'menuScreens')],
        footer: [link('Create Menu Screens', PencilIcon, 'menuScreens/create')],
      },
      {
        access: 'dashboard-menuCategories',
        main: [link('Menu Category', PencilIcon, 'menuCategories')],
        footer: [link('Create Menu Category', PencilIcon, 'menuCategories/create')],
      },
      {
        access: 'dashboard-higlightedItems',
        main: [link('Highlighted Items', CardViewIcon, 'higlightedItems')],
        footer: [link('Create Highlighted Items', PencilIcon, 'higlightedItems/create')],
      },
    ],
  },
  {
    header: 'Pages',
    links: [
      {
        access: 'dashboard-pages',
        main: [link('Pages List', ListViewIcon, 'pages')],
        footer: [link('Create a Pages', PencilIcon, 'pages/create')],
      },
      {
        access: 'dashboard-pagesAccess',
        main: [link('Pages Access', PencilIcon, 'pagesAccess')],
        footer: [link('Create page access', PencilIcon, 'pagesAccess/create')],
      },
    ],
  },
  {
    header: 'Services, FAQ and Games',
    links: [
      {
        access: 'dashboard-services',
        main: [
          link('Services List', PencilIcon, 'services'),
          link('FAQ', HelpIcon, 'faq'),
          link('Games List', PencilIcon, 'games'),
        ],
        footer: [
          link('Create a Services', PencilIcon, 'services/create'),
          link('Add a Q/A', PencilIcon, 'faq/create'),
          link('Add a game', PencilIcon, 'games/create'),
        ],
      },
    ],
  },
  {
    header: 'Tasks',
    links: [
      {
        access: 'dashboard-tasks',
        main: [link('Tasks Manager', ListViewIcon, 'tasksManager')],
        footer: [link('Assign a tasklist', PencilIcon, 'tasksManager/create')],
      },
      {
        access: 'dashboard-tasksList',
        main: [link('Tasks List', ListViewIcon, 'tasksList')],
        footer: [link('Create a tasklist', OpenNewIcon, 'tasksList/create')],
      },
      {
        access: 'dashboard-tasksListModel',
        main: [link('Tasks List Model', ListViewIcon, 'tasksListModel')],
        footer: [link('Create a tasklist model', OpenNewIcon, 'tasksListModel/create')],
      },
    ],
  },
  {
    header: 'Inventory',
    links: [
      {
        access: 'dashboard-inventory',
        main: [link('Inventory List', CardViewIcon, 'inventory')],
        footer: [link('Create a Inventory', PencilIcon, 'inventory/create')],
      },
      {
        access: 'dashboard-inventoryModel',
        main: [link('Inventory Model', ListViewIcon, 'inventoryModel')],
        footer: [link('Create a Inventory Model', PencilIcon, 'inventoryModel/create')],
      },
      {
        access: 'dashboard-inventoryLocation',
        main: [link('Inventory Location', ListViewIcon, 'inventoryLocation')],
        footer: [link('Create a Inventory Location', PencilIcon, 'inventoryLocation/create')],
      },
    ],
  },
  {
    header: 'Setting',
    links: [
      {
        access: 'dashboard-setting',
        main: [link('Setting', CogIcon, 'setting')],
        footer: [link('Create Setting', PencilIcon, 'setting/create')],
      },
      {
        access: 'dashboard-settingUsers',
        main: [link('Setting Users', LogoRoundIcon, 'settingUsers')],
        footer: [link('Create Setting Users', PencilIcon, 'settingUsers/create')],
      },
    ],
  },
  {
    header: 'VelClient',
    links: [
      {
        access: 'dashboard-velClient',
        main: [
          link('Vel Client', ListViewIcon, 'velClient'),
          link('VelRobot Items List', ListViewIcon, 'velRobotItems'),
          link('VelRobot Items Screens', ListViewIcon, 'velRobotItemsScreens'),
        ],
        footer: [link('Create Vel Client', PencilIcon, 'velClient/create')],
      },
    ],
  },
]
