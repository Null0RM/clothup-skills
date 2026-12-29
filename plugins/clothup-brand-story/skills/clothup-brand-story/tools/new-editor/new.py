"""새 브랜드 편집 화면 폴더를 만든다.
python3 new.py 만들_폴더 키(영문 소문자) 브랜드이름 영문이름 "사진 주인"
예) python3 new.py /home/user/brand/editor satur 세터 SATUR "세터 공식몰(레시피그룹)" """
import sys, shutil, pathlib
if len(sys.argv) != 6: sys.exit(__doc__)
out, key, name, en, owner = sys.argv[1:]
if not (key.isascii() and key.isalnum() and key == key.lower()): sys.exit('키는 영문 소문자와 숫자만')
if any(c in name + en + owner for c in "'\\\\<>&`\"$"): sys.exit('이름에 따옴표나 < > & $ 를 쓸 수 없음')
out = pathlib.Path(out)
if out.exists(): sys.exit(f'{out}가 이미 있어서 멈춤')
shutil.copytree(pathlib.Path(__file__).parent / 'base', out)
for f in ('index.html', 'deck.js'):
    p = out / f; s = p.read_text('utf-8')
    for a, b in {'__키__': key, '__이름__': name, '__영문__': en, '__사진 주인__': owner}.items(): s = s.replace(a, b)
    p.write_text(s, 'utf-8')
print(out, '만듦. 다음: deck.js의 [ ] 글과 img/ 사진 바꾸기')
