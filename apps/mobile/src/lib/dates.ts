import { useEffect, useState } from "react";
import { AppState } from "react-native";

// Transaction dates are calendar days ("2026-12-22"), not moments, so they stay
// the same day in every time zone. Months are "2026-12".

const MONTHS = [
  "Januari",
  "Februari",
  "Maret",
  "April",
  "Mei",
  "Juni",
  "Juli",
  "Agustus",
  "September",
  "Oktober",
  "November",
  "Desember",
];
const DAYS = ["Minggu", "Senin", "Selasa", "Rabu", "Kamis", "Jumat", "Sabtu"];

const pad = (value: number) => String(value).padStart(2, "0");

export function toDateKey(date: Date) {
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

// Noon keeps daylight-saving changes from moving the day.
export function fromDateKey(key: string) {
  const [year, month, day] = key.split("-").map(Number);
  return new Date(year, month - 1, day, 12);
}

export function addDays(key: string, days: number) {
  const date = fromDateKey(key);
  date.setDate(date.getDate() + days);
  return toDateKey(date);
}

export const monthOf = (dateKey: string) => dateKey.slice(0, 7);
export const dayOf = (dateKey: string) => Number(dateKey.slice(8));

export function addMonths(month: string, months: number) {
  const [year, index] = month.split("-").map(Number);
  const date = new Date(year, index - 1 + months, 1, 12);
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}`;
}

export function daysInMonth(month: string) {
  const [year, index] = month.split("-").map(Number);
  return new Date(year, index, 0, 12).getDate();
}

export const dateInMonth = (month: string, day: number) =>
  `${month}-${pad(day)}`;

export const monthName = (month: string) =>
  MONTHS[Number(month.slice(5, 7)) - 1];

export const formatMonth = (month: string) =>
  `${monthName(month)} ${month.slice(0, 4)}`;

// "22 Des", with the year once it is not the current one.
export function formatShortDate(key: string, today = toDateKey(new Date())) {
  const year =
    key.slice(0, 4) === today.slice(0, 4) ? "" : ` ${key.slice(0, 4)}`;
  return `${dayOf(key)} ${monthName(key).slice(0, 3)}${year}`;
}

// "Hari ini", "Kemarin", or "Minggu, 20 Des".
export function formatDay(key: string, today = toDateKey(new Date())) {
  if (key === today) return "Hari ini";
  if (key === addDays(today, -1)) return "Kemarin";
  return `${DAYS[fromDateKey(key).getDay()]}, ${formatShortDate(key, today)}`;
}

// "Selasa, 22 Desember".
export function formatLongDay(key: string) {
  return `${DAYS[fromDateKey(key).getDay()]}, ${dayOf(key)} ${monthName(key)}`;
}

// The time an entry was typed in, in the phone's time zone: "12.35".
export function formatTime(iso: string) {
  const date = new Date(iso);
  return `${pad(date.getHours())}.${pad(date.getMinutes())}`;
}

// Today's date, corrected after midnight and when the app comes back.
export function useToday() {
  const [today, setToday] = useState(() => toDateKey(new Date()));
  useEffect(() => {
    const update = () => setToday(toDateKey(new Date()));
    const subscription = AppState.addEventListener("change", update);
    const timer = setInterval(update, 60_000);
    return () => {
      subscription.remove();
      clearInterval(timer);
    };
  }, []);
  return today;
}
