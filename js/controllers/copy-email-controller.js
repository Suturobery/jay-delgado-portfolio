// CONTROLLER: "Copy email" button in the Contact section.
const copyEmailButton = document.getElementById('copy-email');

copyEmailButton?.addEventListener('click', async () => {
  try {
    await navigator.clipboard.writeText(copyEmailButton.dataset.email);
    copyEmailButton.textContent = 'Email copied';
  } catch {
    copyEmailButton.textContent = 'Select the address to copy it';
  }
  setTimeout(() => { copyEmailButton.textContent = 'Copy email'; }, 2500);
});
