import _ from 'lodash';

const dashboardPath = {
  "/": "داشبورد",
  orders: "سفارش‌ها",
  tables: "میز‌ها",
  menu: "منو",
  categories: "دسته‌بندی‌ها",
  staff: "کارمندان",
  analytics: "تحلیل و درآمد",
  settings: "تنظیمات",
};

export const t = (key: string): string => {
  return _.get(dashboardPath, key, "داشبورد");
};
