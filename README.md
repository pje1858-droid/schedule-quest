# Schedule Quest

공부 일정과 숙제를 퀘스트처럼 관리하는 React + TypeScript + Vite PWA 프로젝트입니다.

## 1. 필요한 프로그램

- Node.js LTS: https://nodejs.org/
- Visual Studio Code: https://code.visualstudio.com/

Node.js 설치 후 VS Code를 완전히 껐다가 다시 켜 주세요.

## 2. 프로젝트 폴더 열기

1. 압축을 풀어 `schedule-quest` 폴더를 찾습니다.
2. VS Code를 실행합니다.
3. `파일 → 폴더 열기`를 누릅니다.
4. 압축을 푼 `schedule-quest` 폴더를 선택합니다.

## 3. Supabase 연결 정보 입력

1. 프로젝트 안의 `.env.example` 파일을 복사합니다.
2. 복사한 파일의 이름을 `.env.local`로 바꿉니다.
3. `.env.local`을 열고 아래 두 값을 입력합니다.

```env
VITE_SUPABASE_URL=https://YOUR_PROJECT_REF.supabase.co
VITE_SUPABASE_PUBLISHABLE_KEY=YOUR_SUPABASE_PUBLISHABLE_KEY
```

이 프로젝트의 Supabase 프로젝트 URL과 Publishable key는 프로젝트 생성 시 사용한 값을 입력하면 됩니다. Publishable key만 브라우저 앱에 사용하세요.

**중요:** `secret key`, `service_role` 키 또는 데이터베이스 비밀번호를 프론트엔드 코드나 `.env.local`에 넣지 마세요. `.env.local`은 Git에 올라가지 않도록 `.gitignore`에 등록되어 있습니다.

## 4. 실행하기

VS Code 메뉴에서 `터미널 → 새 터미널`을 누르고 아래 명령어를 한 줄씩 입력합니다.

```bash
npm install
```

설치가 끝나면:

```bash
npm run dev
```

터미널에 표시되는 주소(보통 `http://localhost:5173`)를 Ctrl 키를 누른 채 클릭하거나 브라우저 주소창에 복사해 엽니다.

개발 서버를 끄려면 터미널에서 `Ctrl + C`를 누릅니다.

## 5. 사용 순서

1. 회원가입 후 로그인합니다.
2. 퀘스트 추가를 눌러 공부나 숙제를 등록합니다.
3. 완료 버튼을 누르면 Supabase의 `complete_task` 함수가 실행되고 10 XP가 지급됩니다.
4. XP가 100점 쌓일 때마다 레벨이 1 상승합니다.
5. 랭킹 탭에서 공개 닉네임과 게임 진행 정보를 확인할 수 있습니다.

회원가입 직후 이메일 인증을 요구하도록 Supabase Auth가 설정되어 있다면 메일함에서 인증을 마친 뒤 로그인하세요.

## 6. 배포 빌드 확인

```bash
npm run build
```

빌드 결과물은 `dist` 폴더에 생성됩니다. PWA 서비스 워커와 웹 앱 매니페스트는 Vite 빌드 과정에서 함께 처리됩니다.

## 참고

- 이 앱은 사용자의 로컬 컴퓨터에 자동 설치되거나 VS Code 폴더에 자동 복사되지 않습니다. 압축을 푼 폴더를 VS Code에서 열어 직접 실행해야 합니다.
- 이 프로젝트는 Supabase 데이터베이스의 테이블 및 함수가 이미 준비되어 있다는 전제로 작성되었습니다.
- PWA 설치 메뉴는 브라우저와 HTTPS 배포 환경에 따라 표시 방식이 다를 수 있습니다.
