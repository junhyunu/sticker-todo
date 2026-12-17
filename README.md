# to(day)do

Slush 디자인 시스템 스타일의 할 일 목록 앱입니다.

- 배포 주소: https://sticker-todo-five.vercel.app
- 할 일 추가 · 완료 체크 · 삭제
- 할 일 이름을 눌러 메모 남기기
- 날짜별 달력 보기 (완료 / 일부 완료 / 추가만 함)
- 다크 / 라이트 모드
- 자주 쓰는 할 일 추천 버튼
- 홈 화면에 추가해 앱처럼 실행, 인터넷 없이도 열림 (`manifest.webmanifest`, `sw.js`, `install.js`)

데이터는 각 기기의 브라우저(localStorage)에만 저장되며 서버로 전송되지 않습니다.

`main` 브랜치에 push하면 Vercel이 자동으로 배포합니다.
