export const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function evaluatePasswordStrength(password = '') {
  const checks = [
    password.length >= 8,
    /[A-Z]/.test(password),
    /[0-9]/.test(password),
    /[^A-Za-z0-9]/.test(password),
  ];
  const score = checks.filter(Boolean).length;
  const labels = ['Too short', 'Weak', 'Fair', 'Good', 'Strong'];
  const colors = ['#D18B7A', '#C86B56', '#B78362', '#899582', '#4C5947'];
  return {
    score,
    label: password ? labels[score] : '',
    color: colors[score],
    checks: {
      minLength: checks[0],
      hasUpper: checks[1],
      hasNumber: checks[2],
      hasSymbol: checks[3],
    },
  };
}
