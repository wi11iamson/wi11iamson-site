/* ============================================================
   Jordan Wi11iamson — Main JS
   ============================================================ */

// ---- Scroll animations ----
const observer = new IntersectionObserver((entries) => {
  entries.forEach(e => {
    if (e.isIntersecting) {
      e.target.classList.add('visible');
      // Animate skill bars when visible
      e.target.querySelectorAll('.skill-bar-fill[data-pct]').forEach(bar => {
        bar.style.width = bar.dataset.pct + '%';
      });
    }
  });
}, { threshold: 0.12 });

document.querySelectorAll('.fade-up, .timeline-item, .skill-group').forEach(el => observer.observe(el));

// Trigger skill bars already in view
document.querySelectorAll('.skill-bar-fill[data-pct]').forEach(bar => {
  const rect = bar.getBoundingClientRect();
  if (rect.top < window.innerHeight) bar.style.width = bar.dataset.pct + '%';
});

// ---- Mobile nav ----
const hamburger = document.querySelector('.hamburger');
const navLinks = document.querySelector('.nav-links');
hamburger?.addEventListener('click', () => {
  navLinks?.classList.toggle('open');
  hamburger.classList.toggle('open');
});

// Close nav on link click (mobile)
navLinks?.querySelectorAll('a').forEach(a => {
  a.addEventListener('click', () => {
    navLinks.classList.remove('open');
    hamburger?.classList.remove('open');
  });
});

// ---- Active nav highlight ----
const currentPage = window.location.pathname.split('/').pop() || 'index.html';
document.querySelectorAll('.nav-links a').forEach(a => {
  const href = a.getAttribute('href');
  if (href === currentPage || (currentPage === '' && href === 'index.html')) {
    a.classList.add('active');
  }
});

// ---- Counter animation ----
function animateCounter(el) {
  const target = parseInt(el.dataset.target, 10);
  const duration = 1800;
  const start = performance.now();
  const update = (now) => {
    const elapsed = now - start;
    const progress = Math.min(elapsed / duration, 1);
    const eased = 1 - Math.pow(1 - progress, 3);
    el.textContent = Math.round(eased * target) + (el.dataset.suffix || '');
    if (progress < 1) requestAnimationFrame(update);
  };
  requestAnimationFrame(update);
}

const counterObserver = new IntersectionObserver((entries) => {
  entries.forEach(e => {
    if (e.isIntersecting && !e.target.dataset.animated) {
      e.target.dataset.animated = 'true';
      animateCounter(e.target);
    }
  });
}, { threshold: 0.5 });

document.querySelectorAll('.stat-num[data-target]').forEach(el => counterObserver.observe(el));

// ============================================================
//  CAREER CHAT
// ============================================================
const KB = {
  greetings: ['hi', 'hello', 'hey', 'howdy', 'sup'],
  responses: {
    experience: {
      triggers: ['experience', 'work', 'job', 'career', 'worked', 'history', 'background'],
      answer: `Jordan has <strong>8+ years</strong> of professional software engineering experience. He started as a Full Stack Developer, moved into engineering leadership as a Senior Engineer and Tech Lead, and most recently served as a Principal Engineer at a Series B fintech startup. His career spans startups and scale-ups across fintech, SaaS, and developer tooling.`
    },
    skills: {
      triggers: ['skill', 'technology', 'tech', 'stack', 'language', 'know', 'use', 'proficient', 'expert'],
      answer: `Jordan's core stack is <strong>TypeScript / Node.js / React</strong>, with deep experience in distributed systems and cloud infrastructure (AWS). He's also proficient in Python, Go, PostgreSQL, Redis, Kubernetes, and Terraform. On the leadership side, he excels at system design, technical roadmapping, and mentoring engineers.`
    },
    education: {
      triggers: ['education', 'degree', 'university', 'college', 'school', 'studied', 'study', 'graduate'],
      answer: `Jordan holds a <strong>B.S. in Computer Science</strong> from the University of Washington. He's also completed professional certifications in AWS Solutions Architecture and Google Cloud Professional Data Engineer.`
    },
    contact: {
      triggers: ['contact', 'email', 'reach', 'hire', 'available', 'open', 'opportunity', 'role', 'position'],
      answer: `Jordan is currently open to senior IC and engineering leadership roles. The best way to reach him is via the <a href="contact.html"><strong>Contact page</strong></a>, or connect directly on <a href="https://linkedin.com" target="_blank"><strong>LinkedIn</strong></a>. He typically responds within 1–2 business days.`
    },
    achievements: {
      triggers: ['achievement', 'accomplish', 'proud', 'impact', 'highlight', 'notable', 'award', 'built'],
      answer: `Some highlights from Jordan's career: <br>• Led re-architecture of a monolith → microservices, cutting p99 latency by <strong>62%</strong><br>• Scaled an engineering team from 4 to 22 engineers over 18 months<br>• Shipped a real-time payment reconciliation engine processing <strong>$2B+ annually</strong><br>• Open-source contributor with 1.2k+ GitHub stars across personal projects`
    },
    interests: {
      triggers: ['interest', 'hobby', 'outside', 'personal', 'free time', 'passion', 'enjoy', 'fun'],
      answer: `Outside of engineering, Jordan is an avid trail runner, coffee nerd, and amateur woodworker. He's also passionate about mentoring underrepresented engineers through local coding bootcamps and tech community events in Seattle.`
    },
    location: {
      triggers: ['where', 'location', 'based', 'city', 'remote', 'relocate', 'seattle'],
      answer: `Jordan is based in <strong>Seattle, WA</strong>. He's open to fully remote roles or hybrid arrangements in the Seattle area. He's not looking to relocate at this time.`
    },
    default: {
      answer: `Great question! I'm Jordan's career assistant — I can tell you about his <strong>experience</strong>, <strong>skills</strong>, <strong>education</strong>, <strong>achievements</strong>, or how to <strong>contact</strong> him. What would you like to know?`
    }
  }
};

function findAnswer(input) {
  const lower = input.toLowerCase().trim();
  if (KB.greetings.some(g => lower.includes(g))) {
    return `Hey there! 👋 I'm Jordan's career assistant. Ask me anything about his background, skills, experience, or how to get in touch!`;
  }
  for (const [, entry] of Object.entries(KB.responses)) {
    if (entry.triggers && entry.triggers.some(t => lower.includes(t))) {
      return entry.answer;
    }
  }
  return KB.responses.default.answer;
}

function appendMessage(container, text, isUser = false) {
  const msg = document.createElement('div');
  msg.className = 'chat-msg' + (isUser ? ' user' : '');
  const avatarLetter = isUser ? 'Y' : 'J';
  msg.innerHTML = `
    <div class="msg-avatar">${avatarLetter}</div>
    <div class="msg-bubble">${text}</div>
  `;
  container.appendChild(msg);
  container.scrollTop = container.scrollHeight;
  return msg;
}

function showTyping(container) {
  const msg = document.createElement('div');
  msg.className = 'chat-msg msg-typing';
  msg.innerHTML = `
    <div class="msg-avatar">J</div>
    <div class="msg-bubble">
      <div class="typing-dot"></div>
      <div class="typing-dot"></div>
      <div class="typing-dot"></div>
    </div>
  `;
  container.appendChild(msg);
  container.scrollTop = container.scrollHeight;
  return msg;
}

function initChat() {
  const messagesEl = document.getElementById('chat-messages');
  const inputEl = document.getElementById('chat-input');
  const sendEl = document.getElementById('chat-send');
  const chips = document.querySelectorAll('.suggestion-chip');
  if (!messagesEl) return;

  function sendMessage(text) {
    if (!text.trim()) return;
    appendMessage(messagesEl, text, true);
    if (inputEl) inputEl.value = '';

    // Track in GA4
    if (window.gtag) gtag('event', 'career_chat_message', { message: text.substring(0, 60) });

    const typingEl = showTyping(messagesEl);
    setTimeout(() => {
      typingEl.remove();
      const answer = findAnswer(text);
      appendMessage(messagesEl, answer, false);
    }, 900 + Math.random() * 400);
  }

  sendEl?.addEventListener('click', () => sendMessage(inputEl?.value || ''));
  inputEl?.addEventListener('keydown', e => { if (e.key === 'Enter') sendMessage(inputEl.value); });
  chips.forEach(chip => {
    chip.addEventListener('click', () => {
      sendMessage(chip.textContent.trim());
      chip.style.display = 'none';
    });
  });
}

document.addEventListener('DOMContentLoaded', initChat);

// ---- Contact form (simulated submit) ----
const contactForm = document.getElementById('contact-form');
contactForm?.addEventListener('submit', (e) => {
  e.preventDefault();
  const data = new FormData(contactForm);
  if (window.gtag) gtag('event', 'contact_form_submit', { from: data.get('email') });
  const btn = contactForm.querySelector('button[type=submit]');
  btn.textContent = 'Sending…';
  btn.disabled = true;
  setTimeout(() => {
    contactForm.style.display = 'none';
    document.getElementById('form-success').style.display = 'block';
  }, 1200);
});
