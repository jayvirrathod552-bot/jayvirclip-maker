const { execFile } = require("child_process");
execFile("python", ["-c", "print('Python Node Bridge Active!')"], (err, stdout) => {
  if (err) console.error(err);
  else console.log(stdout.trim());
});
