// ========================================
// Slideshow / Carousel Functions
// ========================================

let slideIndex = 0;
let slideInterval;

// Initialize Slideshow
function initSlideshow() {
    const slides = document.querySelectorAll('.mySlides');
    if (slides.length > 0) {
        showSlides();
    }
}

function showSlides() {
    let i;
    const slides = document.querySelectorAll('.mySlides');
    const dots = document.querySelectorAll('.dot');

    if (slides.length === 0) return;

    for (i = 0; i < slides.length; i++) {
        slides[i].style.display = 'none';
        slides[i].classList.remove('fade-in');
    }

    slideIndex++;
    if (slideIndex > slides.length) { slideIndex = 1 }

    // Show current slide
    slides[slideIndex - 1].style.display = 'block';
    // Add fade class for animation
    setTimeout(() => {
        slides[slideIndex - 1].classList.add('fade-in');
    }, 10);

    // Update dots if they exist
    if (dots.length > 0) {
        for (i = 0; i < dots.length; i++) {
            dots[i].className = dots[i].className.replace(' active', '');
        }
        if (dots[slideIndex - 1]) {
            dots[slideIndex - 1].className += ' active';
        }
    }

    // Clear existing timeout to prevent multiple timers
    if (slideInterval) clearTimeout(slideInterval);

    // Change image every 5 seconds
    slideInterval = setTimeout(showSlides, 5000);
}

// Manual control (optional, if buttons added later)
function currentSlide(n) {
    if (slideInterval) clearTimeout(slideInterval);
    slideIndex = n - 1;
    showSlides();
}

// Initialize on load
document.addEventListener('DOMContentLoaded', initSlideshow);

// Pause slideshow (e.g. on hover)
function pauseSlideshow() {
    if (slideInterval) clearTimeout(slideInterval);
}

// Resume slideshow (e.g. on mouse leave)
function resumeSlideshow() {
    if (slideInterval) clearTimeout(slideInterval);
    slideInterval = setTimeout(showSlides, 5000);
}
