import { useRef, useState } from "react";
import { FaRegUser } from "react-icons/fa6";
import { MdOutlineEmail } from "react-icons/md";
import { RiLockPasswordFill } from "react-icons/ri";
import { Link } from "react-router-dom";
import { getApiErrorMessage, userApi } from "../../api";

const fieldStyle = "flex min-w-0 items-center gap-2.5 rounded-lg border border-[#323232] px-3 focus-within:border-[#0866c2] focus-within:ring-1 focus-within:ring-[#0866c2]";
const inputStyle = "min-w-0 w-full flex-1 py-3.5 outline-none";
const verificationStorageKey = "petcare-registration-verification";

const readVerification = () => {
  try {
    const saved = JSON.parse(sessionStorage.getItem(verificationStorageKey));
    return saved?.verificationId && saved.email && Date.parse(saved.expiresAt) > Date.now() ? saved : null;
  } catch {
    return null;
  }
};

const Register = () => {
  const [verification, setVerification] = useState(readVerification);
  const [formData, setFormData] = useState(() => ({ fullName: "", email: verification?.email ?? "", password: "" }));
  const [code, setCode] = useState("");
  const [pending, setPending] = useState("");
  const [codeError, setCodeError] = useState("");
  const [verified, setVerified] = useState(false);
  const emailInput = useRef(null);
  const codeInput = useRef(null);
  const verificationId = verification?.verificationId;

  const saveVerification = (next) => {
    setVerification(next);
    try {
      if (next) sessionStorage.setItem(verificationStorageKey, JSON.stringify(next));
      else sessionStorage.removeItem(verificationStorageKey);
    } catch {
      // Signup still works in memory if the browser blocks session storage.
    }
  };

  const handleChange = ({ target: { name, value } }) => {
    setFormData((current) => ({ ...current, [name]: value }));
    if (name === "email") {
      saveVerification(null);
      setCode("");
    }
    setCodeError("");
  };

  const sendCode = async () => {
    if (!emailInput.current?.reportValidity()) return;

    setPending("code");
    setCodeError("");
    try {
      if (verificationId) {
        const { data } = await userApi.resendRegistrationCode(verificationId);
        saveVerification({ ...verification, delivery: data.delivery });
        codeInput.current?.focus();
      } else {
        const email = formData.email.trim();
        const { data } = await userApi.requestRegistrationCode(email);
        saveVerification({ email, verificationId: data.verificationId, expiresAt: data.expiresAt, delivery: data.delivery });
      }
      setCode("");
    } catch (error) {
      if (verificationId && error.response?.status === 400) {
        saveVerification(null);
        setCode("");
      }
      setCodeError(getApiErrorMessage(error, "Could not send a verification code."));
    } finally {
      setPending("");
    }
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (!verificationId || code.length !== 6) {
      setCodeError("Verify your email and enter the 6-digit OTP.");
      return;
    }

    setPending("register");
    setCodeError("");
    try {
      await userApi.verifyRegistration({
        verificationId,
        code,
        fullName: formData.fullName.trim(),
        email: formData.email.trim(),
        password: formData.password,
      });
      setFormData({ fullName: "", email: "", password: "" });
      saveVerification(null);
      setCode("");
      setVerified(true);
    } catch (error) {
      setCodeError(getApiErrorMessage(error, "Registration could not be completed."));
    } finally {
      setPending("");
    }
  };

  if (verified) {
    return (
      <main className="mx-auto w-full max-w-lg px-4 py-12 sm:py-16">
        <h1 className="text-2xl font-semibold">Registration successful</h1>
        <p className="mt-2 text-sm text-[#555]">Your email is verified and your PetCare account is ready.</p>
        <Link to="/login" className="mt-5 inline-flex rounded-lg bg-[#0866c2] px-5 py-2.5 font-semibold text-white">
          Sign in
        </Link>
      </main>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="mx-auto w-full max-w-[550px] px-4 sm:px-7.5">
      <h1 className="text-center text-[28px] font-semibold text-[#323232] sm:text-[36px]">
        Create An Account
      </h1>

      <div className="grid w-full gap-3 pt-7 sm:grid-cols-2">
        <button type="button" disabled title="Google sign-up is not configured" className="flex items-center justify-center gap-2 rounded-lg bg-[#EDEEF2] px-3 py-3 text-sm opacity-60">
          <img className="size-5" src="/google.png" alt="" />
          Sign up with Google
        </button>
        <button type="button" disabled title="Apple sign-up is not configured" className="flex items-center justify-center gap-2 rounded-lg bg-[#EDEEF2] px-3 py-3 text-sm opacity-60">
          <img className="h-[18px] w-[15px]" src="/apple.png" alt="" />
          Sign up with Apple
        </button>
      </div>

      <div className="flex w-full items-center gap-4 pt-7">
        <div className="h-px w-full bg-[#323232]" />
        <span>Or</span>
        <div className="h-px w-full bg-[#323232]" />
      </div>

      <div className="flex flex-col gap-4 pt-7">
        <label className={fieldStyle}>
          <FaRegUser className="shrink-0 text-lg" aria-hidden="true" />
          <span className="sr-only">Full name</span>
          <input
            className={inputStyle}
            value={formData.fullName}
            onChange={handleChange}
            type="text"
            name="fullName"
            placeholder="Enter full name"
            maxLength={120}
            required
            autoComplete="name"
          />
        </label>

        <div>
          <div className={fieldStyle}>
            <MdOutlineEmail className="shrink-0 text-lg" aria-hidden="true" />
            <label htmlFor="registration-email" className="sr-only">Email address</label>
            <input
              ref={emailInput}
              id="registration-email"
              className={inputStyle}
              value={formData.email}
              onChange={handleChange}
              type="email"
              name="email"
              placeholder="Enter email"
              maxLength={254}
              required
              disabled={Boolean(pending)}
              autoComplete="email"
            />
            <button
              type="button"
              onClick={sendCode}
              disabled={Boolean(pending) || !formData.email.trim()}
              className="min-h-8 shrink-0 rounded-md bg-[#0866c2] px-2.5 text-xs font-semibold text-white hover:bg-[#0754a0] disabled:opacity-50 sm:px-3 sm:text-sm"
            >
              {pending === "code" ? "Sending…" : verificationId ? "Resend OTP" : "Verify"}
            </button>
          </div>

          {verificationId && (
            <div className="mt-3">
              <label className="block text-sm font-medium text-[#323232]" htmlFor="registration-otp">Email OTP</label>
              <input
                ref={codeInput}
                id="registration-otp"
                type="text"
                inputMode="numeric"
                autoComplete="one-time-code"
                placeholder="Enter 6-digit OTP"
                pattern="[0-9]{6}"
                required
                autoFocus
                value={code}
                onChange={(event) => {
                  setCode(event.target.value.replace(/\D/g, "").slice(0, 6));
                  setCodeError("");
                }}
                className="mt-1 w-full rounded-lg border border-[#ccc] px-3 py-3 font-mono tracking-[0.2em] placeholder:font-sans placeholder:tracking-normal focus-visible:border-[#0866c2] focus-visible:outline-[#0866c2]"
              />
            </div>
          )}
          {codeError && <p className="mt-2 text-sm text-rose-700" role="alert">{codeError}</p>}
          {verificationId && !codeError && (
            <p className="mt-2 text-sm text-[#555]" role="status">
              {verification.delivery === "local-preview"
                ? "Local email preview is on. Copy the 6-digit OTP from the backend terminal."
                : "Enter the 6-digit OTP sent to your email."}
            </p>
          )}
        </div>

        <label className={fieldStyle}>
          <RiLockPasswordFill className="shrink-0 text-lg" aria-hidden="true" />
          <span className="sr-only">Password</span>
          <input
            className={inputStyle}
            type="password"
            value={formData.password}
            onChange={handleChange}
            name="password"
            placeholder="Password"
            minLength={8}
            maxLength={72}
            required
            autoComplete="new-password"
          />
        </label>
      </div>

      <label className="flex items-start gap-2.25 pt-5">
        <input type="checkbox" required className="mt-1" />
        <span>By continuing, you agree to PetCare's Terms of Use and Privacy Policy.</span>
      </label>

      <button
        className="mt-8 w-full rounded-xl bg-[#FEAE11] py-3.5 font-semibold text-[#323232] disabled:opacity-50"
        type="submit"
        disabled={Boolean(pending) || !verificationId || code.length !== 6}
      >
        {pending === "register" ? "Registering…" : "Register user"}
      </button>
    </form>
  );
};

export default Register;
