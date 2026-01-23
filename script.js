// Mobile Navigation Toggle
const mobileMenu = document.getElementById('mobile-menu');
const navMenu = document.querySelector('.nav-menu');

mobileMenu.addEventListener('click', () => {
    mobileMenu.classList.toggle('active');
    navMenu.classList.toggle('active');
});

// Close mobile menu when clicking on a link
document.querySelectorAll('.nav-link').forEach(link => {
    link.addEventListener('click', () => {
        mobileMenu.classList.remove('active');
        navMenu.classList.remove('active');
    });
});

// Smooth scrolling for navigation links
document.querySelectorAll('a[href^="#"]').forEach(anchor => {
    anchor.addEventListener('click', function (e) {
        e.preventDefault();
        const target = document.querySelector(this.getAttribute('href'));
        if (target) {
            target.scrollIntoView({
                behavior: 'smooth',
                block: 'start'
            });
        }
    });
});

// Scroll to demo function
function scrollToDemo() {
    const aiDemoSection = document.getElementById('aiResumeDemo');
    if (aiDemoSection) {
        aiDemoSection.scrollIntoView({
            behavior: 'smooth',
            block: 'start'
        });
    }
}

// Play demo function (placeholder)
function playDemo() {
    scrollToDemo();
    // You could add a video modal or other demo functionality here
}

// Navbar background on scroll
window.addEventListener('scroll', () => {
    const navbar = document.querySelector('.navbar');
    if (window.scrollY > 50) {
        navbar.style.background = 'rgba(255, 255, 255, 0.98)';
        navbar.style.boxShadow = '0 2px 20px rgba(0, 0, 0, 0.1)';
    } else {
        navbar.style.background = 'rgba(255, 255, 255, 0.95)';
        navbar.style.boxShadow = 'none';
    }
});

// Add animation on scroll
const observerOptions = {
    threshold: 0.1,
    rootMargin: '0px 0px -50px 0px'
};

const observer = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
        if (entry.isIntersecting) {
            entry.target.style.animation = 'fadeInUp 0.6s ease-out both';
        }
    });
}, observerOptions);

// Observe elements for animation
document.addEventListener('DOMContentLoaded', () => {
    const animatedElements = document.querySelectorAll('.feature-card, .pricing-card, .section-header');
    animatedElements.forEach(el => observer.observe(el));
});

// Add hover effect to cards
document.querySelectorAll('.feature-card, .pricing-card').forEach(card => {
    card.addEventListener('mouseenter', function() {
        this.style.transform = 'translateY(-10px) scale(1.02)';
    });
    
    card.addEventListener('mouseleave', function() {
        this.style.transform = 'translateY(0) scale(1)';
    });
});

// Add typing effect to hero title
function typeWriter(element, text, speed = 50) {
    let i = 0;
    element.innerHTML = '';
    
    function type() {
        if (i < text.length) {
            element.innerHTML += text.charAt(i);
            i++;
            setTimeout(type, speed);
        }
    }
    
    type();
}

// Initialize typing effect when page loads
window.addEventListener('load', () => {
    const heroTitle = document.querySelector('.hero-title');
    if (heroTitle) {
        const originalText = heroTitle.textContent;
        typeWriter(heroTitle, originalText, 30);
    }
});

// Add parallax effect to hero section
window.addEventListener('scroll', () => {
    const scrolled = window.pageYOffset;
    const hero = document.querySelector('.hero');
    if (hero && scrolled < window.innerHeight) {
        hero.style.transform = `translateY(${scrolled * 0.5}px)`;
    }
});

// AI Resume Generator Demo
let aiResumeForm, aiResumeOutput;

// Functions defined outside DOMContentLoaded
function showLoading() {
    if (!aiResumeOutput) return;
    aiResumeOutput.innerHTML = `
        <div class="loading-state">
            <div class="loading-spinner"></div>
            <div class="loading-text">AI is generating your resume...</div>
        </div>
    `;
}

function showError(message) {
    if (!aiResumeOutput) return;
    aiResumeOutput.innerHTML = `
        <div class="error-state" style="display: flex; flex-direction: column; align-items: center; justify-content: center; height: 200px; color: var(--error-color);">
            <i class="fas fa-exclamation-circle" style="font-size: 3rem; margin-bottom: 1rem;"></i>
            <p style="text-align: center; font-weight: 500;">${message}</p>
        </div>
    `;
}

function generateResume(data) {
    const skillsArray = data.skills.split(',').map(skill => skill.trim()).filter(skill => skill);
    const skillsText = skillsArray.join(', ');
    
    return `
        <div class="generated-resume">
            <div class="resume-header">
                <div class="resume-name">${data.name}</div>
                <div class="resume-role">${data.jobRole}</div>
                <div class="resume-contact">
                    <span>📧 ${data.name.toLowerCase().replace(' ', '.')}@email.com</span>
                    <span>📱 (555) 123-4567</span>
                    <span>📍 San Francisco, CA</span>
                </div>
            </div>
            
            <div class="resume-section">
                <h3>Professional Summary</h3>
                <p>Highly motivated ${data.jobRole} with experience in ${skillsText}. Passionate about delivering innovative solutions and driving business growth through technical excellence and collaborative teamwork.</p>
            </div>
            
            <div class="resume-section">
                <h3>Key Skills</h3>
                <div class="resume-skills">
                    ${skillsArray.map(skill => `<span class="skill-bullet">${skill}</span>`).join('')}
                </div>
            </div>
            
            <div class="resume-section">
                <h3>Core Competencies</h3>
                <p>• Strong problem-solving abilities and analytical thinking</p>
                <p>• Excellent communication and interpersonal skills</p>
                <p>• Proven track record of meeting deadlines and exceeding expectations</p>
                <p>• Continuous learner committed to staying current with industry trends</p>
            </div>
            
            <div class="resume-section">
                <h3>Achievements</h3>
                <p>• Successfully led multiple projects from conception to completion</p>
                <p>• Recognized for outstanding performance and dedication</p>
                <p>• Contributed to team success through mentorship and knowledge sharing</p>
            </div>
        </div>
    `;
}

function displayResume(resumeHTML) {
    if (!aiResumeOutput) return;
    aiResumeOutput.innerHTML = resumeHTML;
    
    // Add fade-in animation
    const resumeElement = aiResumeOutput.querySelector('.generated-resume');
    if (resumeElement) {
        resumeElement.style.opacity = '0';
        resumeElement.style.transform = 'translateY(20px)';
        
        setTimeout(() => {
            resumeElement.style.transition = 'all 0.6s ease-out';
            resumeElement.style.opacity = '1';
            resumeElement.style.transform = 'translateY(0)';
        }, 100);
    }

    // Add hover effects to skill bullets
    const skillBullets = aiResumeOutput.querySelectorAll('.skill-bullet');
    skillBullets.forEach((bullet, index) => {
        bullet.style.opacity = '0';
        bullet.style.transform = 'translateY(10px)';
        
        setTimeout(() => {
            bullet.style.transition = 'all 0.3s ease-out';
            bullet.style.opacity = '1';
            bullet.style.transform = 'translateY(0)';
        }, 600 + (index * 100));
    });
}

// Initialize when DOM is loaded
document.addEventListener('DOMContentLoaded', function() {
    aiResumeForm = document.getElementById('aiResumeForm');
    aiResumeOutput = document.getElementById('aiResumeOutput');

    if (!aiResumeForm || !aiResumeOutput) return;

    // Handle form submission
    aiResumeForm.addEventListener('submit', async function(e) {
        e.preventDefault();
        
        // Get form data
        const formData = {
            name: document.getElementById('aiName').value.trim(),
            jobRole: document.getElementById('aiJobRole').value.trim(),
            skills: document.getElementById('aiSkills').value.trim()
        };

        // Validate form
        if (!formData.name || !formData.jobRole || !formData.skills) {
            showError('Please fill in all fields');
            return;
        }

        // Show loading state
        showLoading();

        // Simulate AI processing
        await new Promise(resolve => setTimeout(resolve, 2000));

        // Generate resume
        const resume = generateResume(formData);
        
        // Display resume with animation
        displayResume(resume);
    });

    // Add input animations
    const inputs = aiResumeForm.querySelectorAll('.form-input');
    inputs.forEach(input => {
        input.addEventListener('focus', function() {
            this.parentElement.style.transform = 'scale(1.02)';
        });
        
        input.addEventListener('blur', function() {
            this.parentElement.style.transform = 'scale(1)';
        });
    });
});
