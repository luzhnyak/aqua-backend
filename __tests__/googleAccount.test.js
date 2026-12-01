/* eslint-env jest */
jest.mock("../db/models/user", () => ({ findOne: jest.fn(), create: jest.fn() }));
jest.mock("../db/services/jwtServices", () => ({ signToken: () => "access", singRefreshToken: () => "refresh" }));
const User = require("../db/models/user");
const users = require("../db/services/userServices");
test("new Google accounts have an unpredictable password rather than a shared login credential", async () => {
  User.findOne.mockReturnValue({ select: async () => null });
  User.create.mockImplementation(async data => ({ ...data, id: "user-id", save: async () => {} }));
  await users.authGoogle({ email: "test@example.com", name: "Tester" });
  const first = User.create.mock.calls[0][0].password;
  expect(first).not.toBe("google12345");
  expect(first).toMatch(/^[a-f0-9]{64}$/);
  await users.authGoogle({ email: "other@example.com" });
  expect(User.create.mock.calls[1][0].password).not.toBe(first);
});
