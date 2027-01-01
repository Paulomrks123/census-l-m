/** Account creation never assigns staff permissions; administrators grant them separately. */
export function teamSignupOptions(email: string, password: string, emailRedirectTo: string) {
  return { email: email.trim().toLowerCase(), password, options: { emailRedirectTo } };
}
