/* eslint-env jest */
jest.mock("../db/models/user", () => ({ findOne: jest.fn(), create: jest.fn() }));
jest.mock("../db/services/emailServices", () => jest.fn().mockImplementation(() => ({ sendHello: jest.fn(), forgotPass: jest.fn() })));
const User = require("../db/models/user");
const Email = require("../db/services/emailServices");
const services = require("../db/services/userServices");
const controllers = require("../controllers/users");
const { serverConfig } = require("../configs");
const { userJoiSchema, userEmailSchema } = require("../schemas/userSchema");
beforeEach(() => jest.clearAllMocks());
test("register and email schemas accept optional mobile client and reject arbitrary clients", () => {
  expect(userJoiSchema.validate({ email: "test@example.com", password: "password123", client: "mobile" }).error).toBeUndefined();
  expect(userEmailSchema.validate({ email: "test@example.com", client: "mobile" }).error).toBeUndefined();
  expect(userEmailSchema.validate({ email: "test@example.com", client: "https://evil.test" }).error).toBeDefined();
});
test.each([undefined, "mobile"])("registration, resend and reset select links for client=%s without changing response", async client => {
  const user = { email: "test@example.com", verificationToken: "verification-token", save: async function () { return this; } };
  User.findOne.mockResolvedValue(null);
  User.create.mockResolvedValue(user);
  const body = { email: user.email, password: "password123", language: "ua", ...(client ? { client } : {}) };
  const res = { status: jest.fn().mockReturnThis(), json: jest.fn() };
  const next = jest.fn();
  await controllers.registerUser({ body }, res, next);
  expect(next).not.toHaveBeenCalled();
  expect(res.json).toHaveBeenCalledWith({ user: { email: user.email } });
  const prefix = client ? "myapp://" : `${serverConfig.frontEndUrl}/`;
  expect(Email.mock.calls[0][1]).toBe(`${prefix}verify/verification-token`);
  User.findOne.mockResolvedValue(user);
  await services.resendVerifyEmail(user.email, "ua", client);
  expect(Email.mock.calls[1][1]).toBe(`${prefix}verify/verification-token`);
  await controllers.forgotPassword({ body }, res, next);
  expect(Email.mock.calls[2][1]).toBe(`${prefix}update-password/${user.verificationToken}`);
});
