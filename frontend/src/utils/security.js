import DOMPurify from 'dompurify';

/**
 * Tẩy rửa dữ liệu đầu vào (Phòng chống XSS)
 * Loại bỏ hoàn toàn các thẻ HTML và Script nguy hiểm.
 */
export const sanitizeInput = (dirtyInput) => {
    if (typeof dirtyInput !== 'string') return dirtyInput;
    
    // Tắt toàn bộ thẻ HTML, chỉ giữ lại Text thuần
    return DOMPurify.sanitize(dirtyInput, {
        ALLOWED_TAGS: [], 
        ALLOWED_ATTR: []
    });
};

/**
 * Nếu sau này làm Rich Text Editor (cho phép in đậm, in nghiêng)
 * thì dùng hàm này để giữ lại các thẻ an toàn.
 */
export const sanitizeRichText = (dirtyHtml) => {
    if (typeof dirtyHtml !== 'string') return dirtyHtml;
    return DOMPurify.sanitize(dirtyHtml);
};