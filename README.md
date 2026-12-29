# clothup 카드뉴스 스킬

clothup.magazine의 브랜드 이야기 카드뉴스와 본문을 Claude로 만드는 스킬입니다. 편집 화면 틀, 점검 도구, 완성 예시가 함께 들어 있습니다.

## 설치 (Claude Code)

이 저장소에 초대받은 GitHub 계정이 필요합니다.

1. 터미널에서 GitHub에 로그인합니다. 한 번만 하면 됩니다.

       gh auth login
       gh auth setup-git

2. Claude Code를 열고 두 줄을 차례로 입력합니다.

       /plugin marketplace add Null0RM/clothup-skills
       /plugin install clothup-brand-story@clothup-skills

3. 새 대화에서 "○○ 브랜드로 카드뉴스 만들어줘"라고 합니다. 브랜드 원고가 있으면 함께 줍니다.

## 설치 (claude.ai, 데스크톱 앱)

Customize > Plugins에서 **Add > Add marketplace**를 누르고, GitHub를 연결한 뒤 `Null0RM/clothup-skills`를 고릅니다.

## 새 판 받기

Claude Code는 자동 업데이트가 꺼져 있습니다. `/plugin`의 Marketplaces에서 `clothup-skills`의 자동 업데이트를 켜거나, 직접 받습니다.

    /plugin marketplace update clothup-skills

## 고치는 사람이 할 일

1. `plugins/clothup-brand-story/` 안을 고칩니다.
2. `plugins/clothup-brand-story/.claude-plugin/plugin.json`의 `version`을 올립니다. 올리지 않으면 받는 사람에게 새 판이 가지 않습니다.
3. `claude plugin validate .`로 확인하고 올립니다.

## 지킬 것

- 이 저장소는 비공개로 둡니다. 브랜드의 사진과 내부 피드백이 들어 있습니다.
- 남의 사진은 올리는 사람이 허락을 챙기고 출처를 적습니다.
- 계정, 비밀번호, 손님 정보는 넣지 않습니다.
