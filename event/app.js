const form = document.querySelector('#registration-form');
const track = document.querySelector('#track');
const status = document.querySelector('.form-status');
const schoolFields = document.querySelectorAll('.school-only');
const collegeFields = document.querySelectorAll('.college-only');
const guardian = document.querySelector('#guardian');

function switchTrack() {
  const isSchool = track.value === 'school';
  const isCollege = track.value === 'college';
  schoolFields.forEach((field) => { field.style.display = isSchool ? 'grid' : 'none'; });
  collegeFields.forEach((field) => { field.style.display = isCollege ? 'grid' : 'none'; });
  document.querySelector('#grade').required = isSchool;
  guardian.required = isSchool;
  document.querySelector('#year').required = isCollege;
  document.querySelector('#team').required = isCollege;
  document.querySelector('#laptop').required = isCollege;
}

track.addEventListener('change', switchTrack);

form.addEventListener('submit', (event) => {
  event.preventDefault();
  status.className = 'form-status';
  if (!form.checkValidity()) {
    form.reportValidity();
    status.textContent = 'Please complete the required fields before continuing.';
    status.classList.add('error');
    return;
  }
  const data = Object.fromEntries(new FormData(form).entries());
  const subject = encodeURIComponent(`Workshop registration interest — ${data.name}`);
  const details = [
    `Name: ${data.name}`,
    `Track: ${data.track}`,
    `WhatsApp: ${data.phone}`,
    `Email: ${data.email || 'Not provided'}`,
    `City: ${data.location}`,
    `Institution: ${data.institution}`,
    `Grade / course: ${data.grade || data.year || 'Not provided'}`,
    `College registration: ${data.team || 'N/A'}`,
    `Laptop access: ${data.laptop || 'N/A'}`,
    `Lunch pass: ${data.lunch}`
  ].join('\n');
  status.innerHTML = 'Thanks — your details are ready to send. <a href="mailto:ravindarraodevarneni@gmail.com?subject=' + subject + '&body=' + encodeURIComponent(details) + '">Send registration request now ↗</a>';
  status.classList.add('success');
});
