"""사진을 카드에 쓸 JPG로 바꾼다(색을 sRGB로, 긴 쪽을 2400px까지로).
python3 photo.py 원본 나올파일.jpg [왼쪽,위,오른쪽,아래]   네 숫자는 잘라 쓸 자리(원본 픽셀)"""
import io, sys
from PIL import Image, ImageCms, ImageOps
if len(sys.argv) < 3: sys.exit(__doc__)
im = Image.open(sys.argv[1]); icc = im.info.get('icc_profile'); im = ImageOps.exif_transpose(im)
if im.mode in ('RGBA', 'LA', 'P'):
    im = im.convert('RGBA'); w = Image.new('RGBA', im.size, 'white'); w.alpha_composite(im); im = w
im = im.convert('RGB')
if icc:
    try: im = ImageCms.profileToProfile(im, ImageCms.ImageCmsProfile(io.BytesIO(icc)), ImageCms.createProfile('sRGB'))
    except ImageCms.PyCMSError: pass
if len(sys.argv) > 3: im = im.crop(tuple(map(int, sys.argv[3].split(','))))
im.thumbnail((2400, 2400)); im.save(sys.argv[2], quality=92); print(sys.argv[2], im.size)
