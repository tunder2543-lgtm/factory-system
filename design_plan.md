# Redesign Plan: Login Page

## 1. Structure Changes
- Update `.login-card` layout to ensure smooth transition between form and graphic side.
- Add specific decorative shapes (SVGs or positioned divs) to the `.welcome-section`.
- Update input field structure to include icon wrappers and the "Show" eye icon.

## 2. Visual Enhancements (CSS)
- **Background**: Change `body` background to a clean light bluish-gray (`#ecf2ff`).
- **Shapes**: Implement the organic top/bottom waves on the right side using inline SVGs or `clip-path`.
- **Inputs**: 
    - Pill shape (`border-radius: 50px`).
    - Soft box-shadow.
    - Icon wrapper: Small purple pill with white icon.
- **Button**: Vibrant gradient (`#a855f7` to `#3b82f6`) with matching colored shadow.
- **Typography**: Bold headers, clean sans-serif for body text.

## 3. Interaction
- Implement/Update "Show password" visibility toggle using the eye icon.
- Maintain existing Supabase login logic.
