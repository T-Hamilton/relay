// Local UI state (no server round-trip). Drives the RTK Query args.
import { createSlice, type PayloadAction } from "@reduxjs/toolkit";

interface FiltersState {
  status: string;
  priority: string;
  search: string;
}

const initialState: FiltersState = { status: "", priority: "", search: "" };

const filtersSlice = createSlice({
  name: "filters",
  initialState,
  reducers: {
    setStatus(s, a: PayloadAction<string>) {
      s.status = a.payload;
    },
    setPriority(s, a: PayloadAction<string>) {
      s.priority = a.payload;
    },
    setSearch(s, a: PayloadAction<string>) {
      s.search = a.payload;
    },
    clearFilters(s) {
      s.status = "";
      s.priority = "";
      s.search = "";
    },
  },
});

export const { setStatus, setPriority, setSearch, clearFilters } =
  filtersSlice.actions;
export default filtersSlice.reducer;
