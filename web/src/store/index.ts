import { configureStore } from "@reduxjs/toolkit";
import createSagaMiddleware from "redux-saga";

import { api } from "./api";
import auth from "./authSlice";
import filters from "./filtersSlice";
import metrics from "./metricsSlice";
import triage from "./triageSlice";
import rootSaga from "./sagas";

export const makeStore = () => {
  const sagaMiddleware = createSagaMiddleware();

  const store = configureStore({
    reducer: {
      [api.reducerPath]: api.reducer,
      auth,
      filters,
      metrics,
      triage,
    },
    middleware: (getDefaultMiddleware) =>
      getDefaultMiddleware().concat(api.middleware, sagaMiddleware),
  });

  sagaMiddleware.run(rootSaga);
  return store;
};

export type AppStore = ReturnType<typeof makeStore>;
export type RootState = ReturnType<AppStore["getState"]>;
export type AppDispatch = AppStore["dispatch"];
