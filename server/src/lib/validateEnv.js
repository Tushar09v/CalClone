const REQUIRED_ENV_VARS = [
  "DATABASE_URL",
  "PORT",
  "CLIENT_ORIGIN",
];

export function validateEnv() {
  const missingVars = REQUIRED_ENV_VARS.filter(
    (name) => !process.env[name] || process.env[name].trim() === ""
  );

  if (missingVars.length > 0) {
    console.error(
      `Missing required environment variables: ${missingVars.join(", ")}`
    );
    process.exit(1);
  }
}

export default validateEnv;
