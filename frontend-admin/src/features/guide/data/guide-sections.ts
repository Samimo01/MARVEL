export type GuideSection = {
  id: string;
  labelKey: string;
  titleKey: string;
  descriptionKey: string;
};

export type GuideGroup = {
  id: string;
  titleKey: string;
  sections: GuideSection[];
};

export const GUIDE_GROUPS: GuideGroup[] = [
  {
    id: "menu",
    titleKey: "sidebar.groups.menu",
    sections: [
      {
        id: "dashboard",
        labelKey: "sidebar.items.dashboard",
        titleKey: "dashboard.heading.title",
        descriptionKey: "dashboard.heading.description",
      },
    ],
  },
  {
    id: "collection",
    titleKey: "sidebar.groups.collection",
    sections: [
      {
        id: "campaigns",
        labelKey: "sidebar.items.campaigns",
        titleKey: "campaigns.heading.title",
        descriptionKey: "campaigns.heading.description",
      },
      {
        id: "events",
        labelKey: "sidebar.items.events",
        titleKey: "campaigns.events.heading.title",
        descriptionKey: "campaigns.events.heading.description",
      },
      {
        id: "financial-donations",
        labelKey: "sidebar.items.financialDonations",
        titleKey: "financialDonations.heading.title",
        descriptionKey: "financialDonations.heading.description",
      },
      {
        id: "natural-donations",
        labelKey: "sidebar.items.naturalDonations",
        titleKey: "naturalDonations.heading.title",
        descriptionKey: "naturalDonations.heading.description",
      },
      {
        id: "collects",
        labelKey: "sidebar.items.collects",
        titleKey: "collects.heading.title",
        descriptionKey: "collects.heading.description",
      },
      {
        id: "missions",
        labelKey: "sidebar.items.missions",
        titleKey: "missions.heading.title",
        descriptionKey: "missions.heading.description",
      },
      {
        id: "requests",
        labelKey: "sidebar.items.requests",
        titleKey: "requests.heading.title",
        descriptionKey: "requests.heading.description",
      },
    ],
  },
  {
    id: "resources",
    titleKey: "sidebar.groups.resources",
    sections: [
      {
        id: "stock",
        labelKey: "sidebar.items.stock",
        titleKey: "stock.heading.title",
        descriptionKey: "stock.heading.description",
      },
      {
        id: "beneficiaries",
        labelKey: "sidebar.items.beneficiaries",
        titleKey: "beneficiaries.heading.title",
        descriptionKey: "beneficiaries.heading.description",
      },
      {
        id: "distributions",
        labelKey: "sidebar.items.distributions",
        titleKey: "distributions.heading.title",
        descriptionKey: "distributions.heading.description",
      },
    ],
  },
  {
    id: "finance",
    titleKey: "sidebar.groups.finance",
    sections: [
      {
        id: "treasury",
        labelKey: "sidebar.items.treasury",
        titleKey: "treasury.heading.title",
        descriptionKey: "treasury.heading.description",
      },
      {
        id: "receipts",
        labelKey: "sidebar.items.receipts",
        titleKey: "receipts.heading.title",
        descriptionKey: "receipts.heading.description",
      },
    ],
  },
  {
    id: "administration",
    titleKey: "sidebar.groups.administration",
    sections: [
      {
        id: "users",
        labelKey: "sidebar.items.users",
        titleKey: "users.heading.title",
        descriptionKey: "users.heading.description",
      },
      {
        id: "notifications",
        labelKey: "header.notifications.title",
        titleKey: "notificationsPage.title",
        descriptionKey: "notificationsPage.description",
      },
    ],
  },
  {
    id: "account",
    titleKey: "sidebar.groups.account",
    sections: [
      {
        id: "profile",
        labelKey: "sidebar.items.userProfile",
        titleKey: "profile.page.title",
        descriptionKey: "profile.page.description",
      },
    ],
  },
];
