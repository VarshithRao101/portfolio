function updatePassport() {
  const track = document.querySelector("#passport-track").value;
  document.querySelector("#passport-display-name").textContent =
    document.querySelector("#passport-name").value.trim() || "Future Explorer";
  document.querySelector("#passport-display-track").textContent =
    track === "school" ? "AI Explorers" : "Agent Builders";
  document.querySelector(".passport-card").dataset.track = track;
  document.querySelector("#passport-register").dataset.track = track;
}
document
  .querySelector("#passport-name")
  .addEventListener("input", updatePassport);
document
  .querySelector("#passport-track")
  .addEventListener("change", updatePassport);
updatePassport();
