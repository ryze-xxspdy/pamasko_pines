export type Style = { color: string; topper: string; lights: string; ornaments: string; floor: string; letter?: string };

export type Gift = { id: number; opened: boolean; sender?: string; message?: string; created?: number };

export type Tree = {
  code: string;
  name: string;
  style: Style;
  created: number;
  unlockAt: number;
  unlocked: boolean;
  owner: boolean;
  gifts: Gift[];
};
