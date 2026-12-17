// Ảnh chụp thật cho thẻ chương ở trang chủ (giấy phép mở, đã cắt về 16:9).
// Nguồn đầy đủ: assets/photos/real/CREDITS.md
const L = {
  by2: ['CC BY 2.0', 'https://creativecommons.org/licenses/by/2.0/'],
  bysa2: ['CC BY-SA 2.0', 'https://creativecommons.org/licenses/by-sa/2.0/'],
  bysa3: ['CC BY-SA 3.0', 'https://creativecommons.org/licenses/by-sa/3.0/'],
  bysa4: ['CC BY-SA 4.0', 'https://creativecommons.org/licenses/by-sa/4.0/'],
};

export const PHOTOS = {
  chassis: { src: 'chassis.jpg', alt: 'Robot sumo có xẻng nghiêng màu đỏ trên sàn thi đấu',
    by: 'veggiefrog', lic: L.by2, url: 'https://www.flickr.com/photos/72139255@N00/2326834483' },
  motor: { src: 'motor.jpg', alt: 'Động cơ DC giảm tốc hộp số trụ, cùng kiểu GA25-370',
    by: 'Zach Hoeken', lic: L.bysa2, url: 'https://www.flickr.com/photos/29642607@N00/3184920081' },
  l298n: { src: 'l298n.jpg', alt: 'Mạch driver L298N màu đỏ nhìn từ trên xuống',
    by: 'lespounder', lic: L.bysa2, url: 'https://www.flickr.com/photos/45703688@N07/20467577599' },
  nano: { src: 'nano.jpg', alt: 'Bo Arduino Nano (bản clone) với cổng mini USB và chip ATmega328P',
    by: 'Xofc', lic: L.bysa4, url: 'https://commons.wikimedia.org/w/index.php?curid=64863691' },
  hcsr04: { src: 'hcsr04.jpg', alt: 'Cảm biến siêu âm HC-SR04 với hai đầu phát và thu',
    by: 'scanlime', lic: L.bysa2, url: 'https://www.flickr.com/photos/22238428@N05/8306324498' },
  tcrt: { src: 'ir.jpg', alt: 'Cảm biến phản xạ hồng ngoại, cùng nguyên lý với TCRT5000',
    by: 'scanlime', lic: L.bysa2, url: 'https://www.flickr.com/photos/22238428@N05/4278523154' },
  battery: { src: 'battery.jpg', alt: 'Pin LiPo 3S dạng hộp có giắc nguồn đỏ',
    by: 'RC Lipo battery', lic: L.bysa3, url: 'https://commons.wikimedia.org/w/index.php?curid=23468041' },
  lm2596: { src: 'lm2596.jpg', alt: 'Mạch hạ áp LM2596 màu xanh với biến trở chỉnh điện áp',
    by: 'Matthew Berardi', lic: L.bysa4, url: 'https://commons.wikimedia.org/w/index.php?curid=80147527' },
};
