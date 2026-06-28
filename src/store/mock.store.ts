import {
  dbGetMocks,
  dbCreateMock,
  dbUpdateMock,
  dbDeleteMock,
  dbGetMocksChart,
} from "@/api-client/local-store";

export const mockStore = {
  getMocks: dbGetMocks,
  createMock: dbCreateMock,
  updateMock: dbUpdateMock,
  deleteMock: dbDeleteMock,
  getMocksChart: dbGetMocksChart,
};

export {
  dbGetMocks,
  dbCreateMock,
  dbUpdateMock,
  dbDeleteMock,
  dbGetMocksChart,
};
