import bcrypt from "bcrypt";

async function run() {
  const password = "Admin#2025";
  const hash = await bcrypt.hash(password, 10);
  console.log(hash);
}

run();
