import { describe, expect, it } from "vitest";
import { classifyEmailError, emailErrorCode, smtpUrlProblem } from "./email-error";

describe("smtpUrlProblem", () => {
  it("accepts a correct Gmail line", () => {
    expect(smtpUrlProblem("smtps://name%40gmail.com:abcdefghijklmnop@smtp.gmail.com:465")).toBeNull();
  });
  it("ignores surrounding whitespace from copy-paste", () => {
    expect(smtpUrlProblem("  smtps://name%40gmail.com:abcdefghijklmnop@smtp.gmail.com:465\n")).toBeNull();
  });
  it("catches spaces in the app password", () => {
    expect(smtpUrlProblem("smtps://name%40gmail.com:abcd efgh ijkl mnop@smtp.gmail.com:465")).toBe("format_space");
  });
  it("catches an unencoded @ in the address", () => {
    expect(smtpUrlProblem("smtps://name@gmail.com:abcdefghijklmnop@smtp.gmail.com:465")).toBe("format_at");
  });
  it("catches a wrong start", () => {
    expect(smtpUrlProblem("name%40gmail.com:abcdefghijklmnop@smtp.gmail.com:465")).toBe("format_scheme");
  });
});

describe("classifyEmailError", () => {
  it("wrong password", () => {
    expect(classifyEmailError({ code: "EAUTH", responseCode: 535, response: "535-5.7.8 Username and Password not accepted" })).toBe("auth");
  });
  it("normal password instead of app password", () => {
    expect(classifyEmailError({ code: "EAUTH", responseCode: 534, response: "534-5.7.9 Application-specific password required" })).toBe("apppw");
  });
  it("blocked sign-in", () => {
    expect(classifyEmailError({ code: "EAUTH", responseCode: 534, response: "534-5.7.14 Please log in with your web browser" })).toBe("browser");
  });
  it("no connection", () => {
    expect(classifyEmailError({ code: "ETIMEDOUT" })).toBe("connect");
  });
  it("never leaks text, only codes", () => {
    expect(emailErrorCode({ code: "EAUTH", responseCode: 535, response: "secret stuff" })).toBe("EAUTH 535");
  });
});
