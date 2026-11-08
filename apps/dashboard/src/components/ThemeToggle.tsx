'use client';

import { useEffect } from 'react';
import { Sun, Moon } from 'lucide-react';

export default function ThemeToggle() {
  useEffect(() => {
    const savedTheme = localStorage.getItem('theme');

    const isDark =
      savedTheme === 'dark' ||
      (savedTheme === null && window.matchMedia('(prefers-color-scheme: dark)').matches);

    document.documentElement.classList.toggle('dark', isDark);
  }, []);

  const toggleTheme = () => {
    const html = document.documentElement;
    const isDark = html.classList.contains('dark');

    html.classList.toggle('dark', !isDark);
    localStorage.setItem('theme', isDark ? 'light' : 'dark');
  };

  return (
    <button
      type="button"
      onClick={toggleTheme}
      aria-label="تغییر تم"
      className="relative h-9 w-16 rounded-lg bg-background text-primary-foreground"
    >
      <div
        className={`absolute top-1 flex h-7 w-7 items-center justify-center rounded-sm bg-accent text-primary-foreground transition-transform duration-500 ease-in-out dark:-translate-x-8 -translate-x-1`}
      >
        <Sun className="size-5 dark:hidden animate-icon-in text-primary" />
        <Moon className="hidden size-5 dark:text-primary dark:block animate-icon-in" />
      </div>
    </button>
  );
}
