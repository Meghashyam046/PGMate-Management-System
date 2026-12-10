import React, { useCallback, useEffect, useState } from 'react';
import { MapPin, Pencil, Save, Sparkles, UtensilsCrossed, X } from 'lucide-react';
import { DashboardLayout } from '../../layouts/DashboardLayout';
import { Modal } from '../../components/Modal';
import { useAuth } from '../../context/AuthContext';
import { menuService } from '../../services/pgmate.service';
import { extractErrorMessage } from '../../utils/formatters';
import type { MenuDay } from '../../types';

const BANGALORE_MENU_PRESETS: Record<string, { label: string; items: MenuDay[] }> = {
  classic: {
    label: 'Bengaluru Classic PG',
    items: [
      {
        day: 'Monday',
        breakfast: 'Mallige Idli, Uddina Vada, Sambar, Coconut Chutney & Filter Coffee',
        lunch: 'Bisi Bele Bath, Boondi, Steamed Rice, Rasam & Curd',
        snacks: 'Maddur Vada & Bengaluru Filter Coffee / Tea',
        dinner: 'Chapati, Paneer Butter Masala, Jeera Rice & Salad',
      },
      {
        day: 'Tuesday',
        breakfast: 'Khara Bath & Kesari Bath (Chow Chow Bath), Chutney & Filter Coffee',
        lunch: 'Ragi Mudde / Rice, Bassaru / Palak Dal, Cabbage Palya & Buttermilk',
        snacks: 'Mangalore Bajji & Masala Chai',
        dinner: 'Phulka, Mixed Veg Kurma, Dal Tadka & Steamed Rice',
      },
      {
        day: 'Wednesday',
        breakfast: 'Crispy Masala Dose, Red Garlic Chutney, Potato Palya & Filter Coffee',
        lunch: 'Steamed Rice, Andhra Chicken Curry / Mushroom Masala, Rasam & Curd',
        snacks: 'Nippat Masala & Ginger Tea',
        dinner: 'Chapati, Chole Masala, Vegetable Pulao & Boondi Raita',
      },
      {
        day: 'Thursday',
        breakfast: 'Akki Rotti with Spicy Chutney, Boiled Eggs / Banana & Coffee',
        lunch: 'Puliyogare, Steamed Rice, Tomato Rasam, Beans Palya & Papad',
        snacks: 'Sweet Corn Sundal & Lemon Tea',
        dinner: 'Phulka, Egg Masala / Kadai Veg, Dal Fry & Curd Rice',
      },
      {
        day: 'Friday',
        breakfast: 'Ghee Ven Pongal, Medu Vada, Sambar, Chutney & Filter Coffee',
        lunch: 'Veg Pulao, Veg Kurma, Steamed Rice, Drumstick Sambar & Curd',
        snacks: 'Onion Pakoda & Filter Coffee',
        dinner: 'Chapati, Dal Makhani, Peas Pulao & Mysore Pak / Gulab Jamun',
      },
      {
        day: 'Saturday',
        breakfast: 'Set Dose & Veg Saagu, Sprouts Bowl & Filter Coffee',
        lunch: 'Vangi Bath, Steamed Rice, Kosambari Salad, Rasam & Curd',
        snacks: 'Bhel Puri & Masala Chai',
        dinner: 'Phulka, Kadai Paneer, Jeera Rice & Hot Tomato Soup',
      },
      {
        day: 'Sunday',
        breakfast: 'Puri Saagu / Chole Bhature, Fresh Fruit & Filter Coffee',
        lunch: 'Bengaluru Special Donne Chicken / Paneer Biryani, Raita & Sweet',
        snacks: 'Masala Vada & Ginger Tea',
        dinner: 'Soft Khichdi, Chapati, Aloo Matar, Curd Rice & Pickle',
      },
    ],
  },
  pureveg: {
    label: 'Bengaluru Pure Veg',
    items: [
      {
        day: 'Monday',
        breakfast: 'Thatte Idli, Chutney, Tiffin Sambar & Filter Coffee',
        lunch: 'Bisi Bele Bath, Kara Boondi, Rice, Rasam & Curd',
        snacks: 'Maddur Vada & Filter Coffee',
        dinner: 'Chapati, Malai Kofta, Jeera Rice & Dal Tadka',
      },
      {
        day: 'Tuesday',
        breakfast: 'Rava Upma, Kesari Bath, Coconut Chutney & Tea',
        lunch: 'Ragi Mudde, Soppu Saaru, Beans Palya & Buttermilk',
        snacks: 'Goli Baje (Mangalore Bajji) & Chai',
        dinner: 'Phulka, Veg Kurma, Rice & Curd',
      },
      {
        day: 'Wednesday',
        breakfast: 'Butter Masala Dose, Aloo Palya & Filter Coffee',
        lunch: 'Puliyogare, Rice, Drumstick Sambar & Papad',
        snacks: 'Congress Kadlekai Masala & Tea',
        dinner: 'Chapati, Rajma Masala, Pulao & Boondi Raita',
      },
      {
        day: 'Thursday',
        breakfast: 'Akki Rotti, Roasted Gram Chutney & Coffee',
        lunch: 'Tomato Bath, Rice, Rasam, Aloo Fry & Curd',
        snacks: 'Peanut Sundal & Lemon Tea',
        dinner: 'Phulka, Paneer Bhurji, Dal Fry & Curd Rice',
      },
      {
        day: 'Friday',
        breakfast: 'Ghee Pongal, Vada, Sambar & Filter Coffee',
        lunch: 'Palak Pulao, Raita, Rice, Dal & Papad',
        snacks: 'Onion Pakoda & Masala Chai',
        dinner: 'Chapati, Chana Masala, Jeera Rice & Payasam',
      },
      {
        day: 'Saturday',
        breakfast: 'Neer Dose / Set Dose with Veg Saagu & Coffee',
        lunch: 'Vangi Bath, Kosambari, Rice, Sambar & Curd',
        snacks: 'Bhel Puri & Tea',
        dinner: 'Phulka, Kadai Paneer, Veg Fried Rice & Soup',
      },
      {
        day: 'Sunday',
        breakfast: 'Poori Bhaji, Rava Kesari & Filter Coffee',
        lunch: 'Bengaluru Paneer & Mushroom Donne Biryani, Raita & Holige',
        snacks: 'Aloo Bonda & Ginger Tea',
        dinner: 'Moong Dal Khichdi, Chapati & Curd Rice',
      },
    ],
  },
  protein: {
    label: 'Bengaluru Tech-Hub High Protein',
    items: [
      {
        day: 'Monday',
        breakfast: '2 Boiled Eggs / Paneer Bhurji, Idli Sambar & Filter Coffee',
        lunch: 'Brown/White Rice, Dal Tadka, Soya Chunks Curry & Curd',
        snacks: 'Sprouts Chaat & Filter Coffee',
        dinner: 'Multigrain Chapati, Grilled Paneer / Chicken, Rice & Salad',
      },
      {
        day: 'Tuesday',
        breakfast: 'Moong Dal Chilla / Omelette, Peanut Chutney & Coffee',
        lunch: 'Ragi Mudde / Rice, Palak Dal, Rajma & Buttermilk',
        snacks: 'Roasted Makhana & Green Tea',
        dinner: 'Phulka, Chickpea Curry, Jeera Rice & Boiled Veg',
      },
      {
        day: 'Wednesday',
        breakfast: 'Pesarattu Dose, Ginger Chutney, Eggs / Sprouts & Coffee',
        lunch: 'Steamed Rice, Pepper Chicken / Kadai Mushroom & Curd',
        snacks: 'Boiled Sweet Corn & Masala Chai',
        dinner: 'Chapati, Paneer Tikka Masala, Pulao & Salad',
      },
      {
        day: 'Thursday',
        breakfast: 'Oats Upma, Boiled Eggs / Banana Shake & Coffee',
        lunch: 'Quinoa/Rice Khichdi, Dal Fry, Bhindi & Curd',
        snacks: 'Peanut Masala & Lemon Tea',
        dinner: 'Phulka, Egg Curry / Soya Keema, Dal & Rice',
      },
      {
        day: 'Friday',
        breakfast: 'Ragi Dose, Chutney, Sprouts Salad & Filter Coffee',
        lunch: 'Veg Pulao, Chole, Cucumber Raita & Papad',
        snacks: 'Paneer Pakoda & Tea',
        dinner: 'Chapati, Dal Makhani, Rice & Fruit Custard',
      },
      {
        day: 'Saturday',
        breakfast: 'Set Dose, Veg Saagu, 2 Eggs / Paneer & Coffee',
        lunch: 'Rice, Sambar, Beans Stir-fry, Curd & Kosambari',
        snacks: 'Chana Jor Garam & Coffee',
        dinner: 'Phulka, Palak Paneer, Jeera Rice & Tomato Soup',
      },
      {
        day: 'Sunday',
        breakfast: 'Bread Omelette / Chole Bhature & Fresh Juice',
        lunch: 'Bengaluru Donne Chicken / Paneer Biryani, Boiled Egg & Raita',
        snacks: 'Veg Cutlet & Ginger Tea',
        dinner: 'Light Khichdi, Phulka, Dal & Curd Rice',
      },
    ],
  },
};

export const MenuPage: React.FC = () => {
  const { user } = useAuth();
  const isOwner = user?.role === 'owner';

  const [menu, setMenu] = useState<MenuDay[]>([]);
  const [draft, setDraft] = useState<MenuDay[]>([]);
  const [editing, setEditing] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  // Quick single-day modal edit
  const [dayModalIndex, setDayModalIndex] = useState<number | null>(null);
  const [dayDraft, setDayDraft] = useState<MenuDay | null>(null);

  const todayName = new Intl.DateTimeFormat('en-US', { weekday: 'long' }).format(new Date());

  const loadMenu = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const list = await menuService.getAll();
      setMenu(list);
      setDraft(list);
    } catch (err) {
      setError(extractErrorMessage(err, 'Failed to load weekly mess menu.'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadMenu();
  }, [loadMenu]);

  const handleFieldChange = (
    dayIndex: number,
    field: 'breakfast' | 'lunch' | 'snacks' | 'dinner',
    value: string
  ) => {
    setDraft((prev) =>
      prev.map((row, idx) => (idx === dayIndex ? { ...row, [field]: value } : row))
    );
  };

  const applyPreset = async (presetKey: string) => {
    const preset = BANGALORE_MENU_PRESETS[presetKey];
    if (!preset) return;
    setDraft(preset.items);
    if (!editing) {
      setSaving(true);
      setError('');
      setSuccess('');
      try {
        const updated = await menuService.update(preset.items);
        setMenu(updated);
        setDraft(updated);
        setSuccess(`Switched to "${preset.label}" menu for all residents.`);
      } catch (err) {
        setError(extractErrorMessage(err, 'Unable to apply Bengaluru preset menu.'));
      } finally {
        setSaving(false);
      }
    }
  };

  const handleSave = async () => {
    setSaving(true);
    setError('');
    setSuccess('');
    try {
      const updated = await menuService.update(draft);
      setMenu(updated);
      setDraft(updated);
      setEditing(false);
      setSuccess('Bengaluru PG weekly food menu updated for all residents.');
    } catch (err) {
      setError(extractErrorMessage(err, 'Unable to update weekly menu.'));
    } finally {
      setSaving(false);
    }
  };

  const handleSaveSingleDay = async (e: React.FormEvent) => {
    e.preventDefault();
    if (dayModalIndex === null || !dayDraft) return;
    setSaving(true);
    setError('');
    setSuccess('');
    try {
      const nextMenu = menu.map((row, idx) => (idx === dayModalIndex ? dayDraft : row));
      const updated = await menuService.update(nextMenu);
      setMenu(updated);
      setDraft(updated);
      setDayModalIndex(null);
      setDayDraft(null);
      setSuccess(`Updated ${dayDraft.day}'s menu successfully.`);
    } catch (err) {
      setError(extractErrorMessage(err, 'Unable to update day menu.'));
    } finally {
      setSaving(false);
    }
  };

  return (
    <DashboardLayout
      title="Bengaluru PG Mess Menu"
      breadcrumb={`PGMate / ${isOwner ? 'Owner' : 'Tenant'} / Mess Menu`}
      primaryAction={
        isOwner ? (
          editing ? (
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  setDraft(menu);
                  setEditing(false);
                }}
                className="inline-flex items-center gap-1 rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 whitespace-nowrap"
              >
                <X className="h-3.5 w-3.5" />
                <span>Cancel</span>
              </button>
              <button
                type="button"
                onClick={handleSave}
                disabled={saving}
                className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-700 disabled:opacity-60 whitespace-nowrap"
              >
                <Save className="h-3.5 w-3.5" />
                <span>{saving ? 'Saving...' : 'Save Menu'}</span>
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => {
                setSuccess('');
                setEditing(true);
              }}
              className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-700 whitespace-nowrap shrink-0"
            >
              <Pencil className="h-4 w-4" />
              <span>Change Full Menu</span>
            </button>
          )
        ) : undefined
      }
    >
      {/* Bangalore PG Kitchen Banner + Quick Presets */}
      <div className="mb-5 flex flex-col gap-4 rounded-xl border border-indigo-200 bg-gradient-to-r from-indigo-50 via-white to-teal-50 p-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-start gap-3">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-indigo-600 text-white">
            <MapPin className="h-4 w-4" />
          </div>
          <div>
            <p className="text-sm font-bold text-slate-900">
              Bengaluru Kitchen · Fresh South &amp; North Indian PG Meals
            </p>
            <p className="mt-0.5 text-xs text-slate-600">
              Includes morning Bengaluru Filter Coffee, unlimited rice/sambar, and Sunday Donne Biryani specials.
            </p>
          </div>
        </div>

        {isOwner && (
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1 text-xs font-semibold text-indigo-700">
              <Sparkles className="h-3.5 w-3.5" />
              <span>Switch Preset:</span>
            </span>
            {Object.entries(BANGALORE_MENU_PRESETS).map(([key, preset]) => (
              <button
                key={key}
                type="button"
                disabled={saving}
                onClick={() => applyPreset(key)}
                className="rounded-lg border border-indigo-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-indigo-700 transition-colors hover:bg-indigo-600 hover:text-white disabled:opacity-60 whitespace-nowrap"
              >
                {preset.label}
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Meal Timings Strip */}
      <div className="mb-6 grid grid-cols-2 gap-3 sm:grid-cols-4">
        <div className="rounded-xl border border-amber-200 bg-amber-50/70 px-4 py-3">
          <p className="text-xs font-semibold text-amber-800">Breakfast</p>
          <p className="mt-0.5 font-mono text-xs text-amber-900 tabular-nums">7:30 AM – 9:30 AM</p>
        </div>
        <div className="rounded-xl border border-emerald-200 bg-emerald-50/70 px-4 py-3">
          <p className="text-xs font-semibold text-emerald-800">Lunch</p>
          <p className="mt-0.5 font-mono text-xs text-emerald-900 tabular-nums">12:30 PM – 2:30 PM</p>
        </div>
        <div className="rounded-xl border border-indigo-200 bg-indigo-50/70 px-4 py-3">
          <p className="text-xs font-semibold text-indigo-800">Evening Snacks</p>
          <p className="mt-0.5 font-mono text-xs text-indigo-900 tabular-nums">5:00 PM – 6:00 PM</p>
        </div>
        <div className="rounded-xl border border-teal-200 bg-teal-50/70 px-4 py-3">
          <p className="text-xs font-semibold text-teal-800">Dinner</p>
          <p className="mt-0.5 font-mono text-xs text-teal-900 tabular-nums">8:00 PM – 10:00 PM</p>
        </div>
      </div>

      {error && (
        <div
          role="alert"
          className="mb-5 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700"
        >
          {error}
        </div>
      )}

      {success && (
        <div
          role="status"
          className="mb-5 rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-700"
        >
          {success}
        </div>
      )}

      {loading ? (
        <div className="h-80 animate-pulse rounded-xl border border-slate-200 bg-white" />
      ) : (
        <div className="overflow-hidden rounded-xl border border-slate-200 bg-white">
          <div className="flex items-center justify-between border-b border-slate-200 bg-gradient-to-r from-indigo-600 to-teal-600 px-5 py-3.5 text-white">
            <div className="flex items-center gap-2">
              <UtensilsCrossed className="h-4 w-4" />
              <h2 className="text-sm font-bold">7-Day Bengaluru PG Dining Schedule</h2>
            </div>
            <span className="text-xs font-medium text-indigo-100">Today: {todayName}</span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600">
                <tr>
                  <th className="px-5 py-3.5">Day</th>
                  <th className="px-5 py-3.5">Breakfast</th>
                  <th className="px-5 py-3.5">Lunch</th>
                  <th className="px-5 py-3.5">Snacks</th>
                  <th className="px-5 py-3.5">Dinner</th>
                  {isOwner && !editing && <th className="px-5 py-3.5 text-right">Change</th>}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {(editing ? draft : menu).map((row, idx) => {
                  const isToday = row.day === todayName;
                  return (
                    <tr
                      key={row.day}
                      className={isToday ? 'bg-indigo-50/60' : 'hover:bg-slate-50'}
                    >
                      <td className="px-5 py-3.5 font-semibold text-slate-900 whitespace-nowrap">
                        {row.day}
                        {isToday && (
                          <span className="ml-2 text-xs font-semibold text-indigo-700">
                            · Today
                          </span>
                        )}
                      </td>

                      {(['breakfast', 'lunch', 'snacks', 'dinner'] as const).map((meal) => (
                        <td key={meal} className="px-5 py-3.5 text-slate-700 align-top">
                          {editing ? (
                            <textarea
                              rows={2}
                              value={row[meal]}
                              onChange={(e) => handleFieldChange(idx, meal, e.target.value)}
                              className="w-full min-w-[160px] rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs focus:border-indigo-600 focus:outline-none"
                            />
                          ) : (
                            <span className="text-xs leading-relaxed">{row[meal]}</span>
                          )}
                        </td>
                      ))}

                      {isOwner && !editing && (
                        <td className="px-5 py-3.5 text-right align-top">
                          <button
                            type="button"
                            onClick={() => {
                              setDayModalIndex(idx);
                              setDayDraft({ ...row });
                            }}
                            className="inline-flex items-center gap-1 rounded-lg border border-indigo-200 bg-indigo-50 px-2.5 py-1.5 text-xs font-semibold text-indigo-700 hover:bg-indigo-100 whitespace-nowrap"
                          >
                            <Pencil className="h-3 w-3" />
                            <span>Change</span>
                          </button>
                        </td>
                      )}
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Single-Day Change Menu Modal */}
      <Modal
        open={dayDraft !== null}
        onClose={() => {
          setDayModalIndex(null);
          setDayDraft(null);
        }}
        title={dayDraft ? `Change ${dayDraft.day}'s Mess Menu` : ''}
        subtitle="Update breakfast, lunch, snacks, or dinner items for this day."
      >
        {dayDraft && (
          <form onSubmit={handleSaveSingleDay} className="space-y-4">
            {(['breakfast', 'lunch', 'snacks', 'dinner'] as const).map((meal) => (
              <div key={meal}>
                <label className="block text-sm font-medium capitalize text-slate-700">
                  {meal}
                </label>
                <input
                  type="text"
                  required
                  minLength={2}
                  maxLength={160}
                  value={dayDraft[meal]}
                  onChange={(e) =>
                    setDayDraft((prev) => (prev ? { ...prev, [meal]: e.target.value } : prev))
                  }
                  className="mt-1.5 block w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-indigo-600 focus:outline-none"
                />
              </div>
            ))}

            <div className="flex items-center justify-end gap-3 border-t border-slate-200 pt-4">
              <button
                type="button"
                onClick={() => {
                  setDayModalIndex(null);
                  setDayDraft(null);
                }}
                className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={saving}
                className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-700 disabled:opacity-60"
              >
                {saving ? 'Saving...' : 'Save Day Menu'}
              </button>
            </div>
          </form>
        )}
      </Modal>
    </DashboardLayout>
  );
};
