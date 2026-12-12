// BO CAU HOI SINH THEM — GLM 5.3 (Hermes) soan 12/12/2026.
// Muc dich: bo sung cho bank 799 cau, nham thang lo hong wrong-log (workload types,
// DaemonSet, control loop, etcd/apiserver, apply vs create, maxSurge/maxUnavailable,
// CrashLoopBackOff, cgroups) + phu dom4 theo trong so de 44/28/16/12.
// Moi cau: dap an kiem tra lai voi chuan KCNA/Kubernetes; 'vi' la giai thich chi tiet.
window.GEN = [
 {
  "id": "G01",
  "day": 4,
  "dom4": "Kubernetes Fundamentals",
  "dom": "Workload",
  "src": "hermes-gen",
  "q": "You deploy a log-collection agent that must run on EVERY node, including nodes added later. Which workload type do you use?",
  "opts": [
   "Deployment",
   "DaemonSet",
   "StatefulSet",
   "ReplicaSet"
  ],
  "ans": "B",
  "expl": "A DaemonSet places exactly one Pod per node and automatically creates a Pod on newly joined nodes.",
  "vi": "DaemonSet = 'người gác' đứng ở MỌI node: mỗi node đúng 1 Pod, node mới gia nhập thì DaemonSet controller TỰ TẠO Pod trên node đó luôn. Từ khóa quyết định: 'EVERY node' + 'nodes added later'.\n• A/C/D sai: Deployment/ReplicaSet/StatefulSet chỉ quan tâm SỐ LƯỢNG replica, không quan tâm Pod phải có mặt trên node nào — Pod có thể dồn cả về 1 node.",
  "note": "Lỗ hổng lặp lại 2 lần (16/11, 09/12) — nhớ 'D của Daemon = Duty on every node'.",
  "srcDay": 4,
  "topicDay": 4,
  "topic": "DaemonSet"
 },
 {
  "id": "G02",
  "day": 4,
  "dom4": "Kubernetes Fundamentals",
  "dom": "Workload",
  "src": "hermes-gen",
  "q": "A monitoring agent needs to collect metrics from each node locally. What is the most appropriate way to run it?",
  "opts": [
   "As a Deployment with 3 replicas",
   "As a DaemonSet",
   "As a Job running once per day",
   "As a StatefulSet"
  ],
  "ans": "B",
  "expl": "Node-level agents (monitoring, logging) use a DaemonSet so every node has one instance.",
  "vi": "Agent thu thập metrics/logs cần chạy SÁT mỗi node (đọc /proc, container runtime...) → DaemonSet, mỗi node 1 con, đúng chỗ đúng lúc. Đây là use-case kinh điển: Prometheus node exporter, Fluent Bit, CNI agents, kube-proxy đều chạy kiểu DaemonSet.\n• Deployment (A) không đảm bảo phủ mọi node; Job (C) chạy xong chết, không thu được liên tục; StatefulSet (D) dành cho app có state, agent không cần stable identity.",
  "srcDay": 4,
  "topicDay": 4,
  "topic": "DaemonSet cho monitoring agent"
 },
 {
  "id": "G03",
  "day": 3,
  "dom4": "Kubernetes Fundamentals",
  "dom": "Workload",
  "src": "hermes-gen",
  "q": "You need to run a stateless web application with 3 identical replicas and the ability to update it without downtime. Which object do you choose?",
  "opts": [
   "Pod",
   "StatefulSet",
   "Deployment",
   "Job"
  ],
  "ans": "C",
  "expl": "Deployment manages stateless replicas with rolling updates.",
  "vi": "Deployment = workload cho app STATELESS: tạo/quản ReplicaSet giữ đúng số replica, và có chiến lược rolling update (thay dần từng Pod) nên nâng cấp không downtime. Keyword: 'stateless' + 'rolling update' → Deployment.\n• Pod (A) chỉ 1 đơn vị lẻ không tự scale/self-heal; StatefulSet (B) cho app CÓ state (database); Job (D) chạy xong kết thúc.",
  "srcDay": 3,
  "topicDay": 3,
  "topic": "Deployment cho app stateless"
 },
 {
  "id": "G04",
  "day": 4,
  "dom4": "Kubernetes Fundamentals",
  "dom": "Workload",
  "src": "hermes-gen",
  "q": "Your database requires each instance to keep a stable hostname (db-0, db-1) and its own persistent volume, and to start in order. Which workload fits?",
  "opts": [
   "Deployment",
   "DaemonSet",
   "StatefulSet",
   "CronJob"
  ],
  "ans": "C",
  "expl": "StatefulSet provides stable network identity, ordered startup, and one PVC per Pod.",
  "vi": "StatefulSet sinh ra cho app 'cư dân có CMND': Pod có TÊN RIÊNG cố định (db-0, db-1, db-2...), network identity ổn định (DNS riêng mỗi Pod), khởi động THEO THỨ TỰ 0→1→2 (scale up) và tắt ngược lại, mỗi Pod một PVC riêng gắn suốt đời. Keyword: 'stable identity' + 'ordered startup' + 'storage per Pod'.\n• Deployment (A): Pod vô danh, thay nhau tự do — với database là thảm họa (2 Pod ghi cùng volume).",
  "srcDay": 4,
  "topicDay": 4,
  "topic": "StatefulSet"
 },
 {
  "id": "G05",
  "day": 4,
  "dom4": "Kubernetes Fundamentals",
  "dom": "Workload",
  "src": "hermes-gen",
  "q": "Which workload object runs a task to completion exactly once (e.g., a data conversion batch)?",
  "opts": [
   "Deployment",
   "Job",
   "DaemonSet",
   "ReplicaSet"
  ],
  "ans": "B",
  "expl": "A Job creates Pods and retries until the task completes successfully.",
  "vi": "Job = 'việc một lần': tạo Pod chạy tới khi THÀNH CÔNG thì kết thúc (Pod chuyển Completed, không chạy lại). Job còn retry nếu Pod fail (theo backoffLimit). Keyword: 'run to completion' / 'batch'.\n• Deployment/ReplicaSet (A/D) giữ Pod chạy MÃI MÃI (long-running); DaemonSet (C) là mỗi node 1 Pod. CronJob = Job có lịch chạy lặp lại theo cron.",
  "srcDay": 4,
  "topicDay": 4,
  "topic": "Job"
 },
 {
  "id": "G06",
  "day": 4,
  "dom4": "Kubernetes Fundamentals",
  "dom": "Workload",
  "src": "hermes-gen",
  "q": "You need to run a database backup every night at 2 AM. Which object do you use?",
  "opts": [
   "DaemonSet",
   "Job",
   "CronJob",
   "Deployment with HPA"
  ],
  "ans": "C",
  "expl": "A CronJob schedules Jobs on a recurring time schedule (cron format).",
  "vi": "CronJob = Job + đồng hồ: theo lịch cron (vd '0 2 * * *' = 2h sáng mỗi ngày) nó SINH RA một Job, Job đó tạo Pod chạy backup xong kết thúc. Keyword: 'scheduled/recurring'.\n• Job (B) chỉ chạy 1 lần; DaemonSet (A) liên tục mỗi node; HPA (D) là scale Pod theo tải, không liên quan lịch.",
  "srcDay": 4,
  "topicDay": 4,
  "topic": "CronJob"
 },
 {
  "id": "G07",
  "day": 3,
  "dom4": "Kubernetes Fundamentals",
  "dom": "Workload",
  "src": "hermes-gen",
  "q": "When you scale a Deployment from 3 to 5 replicas, which object actually creates the 2 new Pods?",
  "opts": [
   "The Deployment itself",
   "The ReplicaSet owned by the Deployment",
   "kube-scheduler",
   "The kubelet on each node"
  ],
  "ans": "B",
  "expl": "A Deployment owns a ReplicaSet; the ReplicaSet controller creates/deletes Pods to match the desired count.",
  "vi": "Deployment là 'quản lý cấp trên': giữ lịch sử + chiến lược rollout, còn việc 'giữ đúng số replica' (tạo Pod mới/xóa Pod thừa) do REPLICASET nó sở hữu đảm nhiệm. Scale 3→5: Deployment controller sửa replicas của ReplicaSet HIỆN TẠI thành 5 (không sinh ReplicaSet mới) → ReplicaSet controller tạo 2 Pod mới.\n• kube-scheduler (C) chỉ CHỌN node cho Pod đã được tạo; kubelet (D) chạy Pod trên node — không ai trong 2 ông này 'tạo' Pod từ Deployment.\nĐây là câu phân tầng kinh điển: Deployment → ReplicaSet → Pod.",
  "srcDay": 3,
  "topicDay": 3,
  "topic": "Deployment → ReplicaSet tạo Pod"
 },
 {
  "id": "G08",
  "day": 3,
  "dom4": "Kubernetes Fundamentals",
  "dom": "Workload",
  "src": "hermes-gen",
  "q": "What is a sidecar container?",
  "opts": [
   "A container running outside the Pod next to it",
   "A helper container in the SAME Pod as the main container, sharing network and volumes",
   "A container managed by a separate Deployment",
   "A container that replaces the main container when it fails"
  ],
  "ans": "B",
  "expl": "A sidecar is a secondary container in the same Pod, cooperating with the main container over shared network/volumes.",
  "vi": "Sidecar = 'ghế phụ trong cùng xe': nằm TRONG cùng Pod với container chính, chung network namespace (gọi nhau qua localhost), chung volumes → hỗ trợ chính: log shipper, proxy (service mesh Envoy), config loader. Keyword: 'helper/supplementary container in the same Pod'.\n• A sai: sidecar phải cùng Pod; C sai: Deployment riêng là Pod khác, IP khác; D sai: không có cơ chế thay thế, Pod chết là cả Pod được tạo lại.",
  "srcDay": 3,
  "topicDay": 3,
  "topic": "Sidecar container"
 },
 {
  "id": "G09",
  "day": 4,
  "dom4": "Kubernetes Fundamentals",
  "dom": "Workload",
  "src": "hermes-gen",
  "q": "A StatefulSet with 3 replicas is scaling down to 1. In what order are Pods terminated?",
  "opts": [
   "Random order",
   "web-0, then web-1, then web-2",
   "web-2, then web-1",
   "All three simultaneously"
  ],
  "ans": "C",
  "expl": "StatefulSet scales down in reverse order — highest ordinal first.",
  "vi": "StatefulSet có tính NGUYÊN TẮC thứ tự: scale UP theo 0→1→2 (web-0 khởi động xong mới tới web-1), scale DOWN ngược lại 2→1→0 (web-2 chết trước). Lí do: web-0 thường là 'primary' (vd database master) — giữ nó sống lâu nhất.\n• B là chiều scale UP; A/D phá vỡ thứ tự mà StatefulSet sinh ra để đảm bảo.",
  "srcDay": 4,
  "topicDay": 4,
  "topic": "Thứ tự scale down của StatefulSet"
 },
 {
  "id": "G10",
  "day": 4,
  "dom4": "Kubernetes Fundamentals",
  "dom": "Workload",
  "src": "hermes-gen",
  "q": "A node running a DaemonSet Pod is drained and removed from the cluster. What happens to that Pod?",
  "opts": [
   "It is rescheduled to another node",
   "It is deleted along with the node",
   "It stays Pending forever",
   "The DaemonSet recreates it on the same node"
  ],
  "ans": "B",
  "expl": "DaemonSet Pods are tied to their node — when the node goes away, the Pod is garbage-collected, not rescheduled elsewhere.",
  "vi": "Pod của DaemonSet bị 'neo' vào đúng MỘT node: DaemonSet controller tạo Pod kèm sẵn nodeAffinity (matchFields theo metadata.name = tên node đích), rồi scheduler mặc định bind Pod vào đúng node đó. Pod còn được tự gắn toleration cho các taint not-ready/unreachable/unschedulable... nên drain (--ignore-daemonsets) không đuổi nó đi. Khi Node bị xóa khỏi cluster → Pod bị dọn theo (garbage collected), KHÔNG dời sang node khác — vì mọi node còn lại ĐÃ có Pod của DaemonSet đó rồi, dời sang là thừa.\n• A là hành vi của Deployment/ReplicaSet Pod; C sai — Pod bị xóa chứ không treo Pending; D không thể — node đã không tồn tại.",
  "srcDay": 4,
  "topicDay": 4,
  "topic": "DaemonSet khi node bị xóa"
 },
 {
  "id": "G11",
  "day": 21,
  "dom4": "Kubernetes Fundamentals",
  "dom": "Workload",
  "src": "hermes-gen",
  "q": "Which Deployment strategy causes temporary downtime because all old Pods are killed before new ones start?",
  "opts": [
   "RollingUpdate",
   "Recreate",
   "Blue-green",
   "Canary"
  ],
  "ans": "B",
  "expl": "Recreate deletes all old Pods first, then creates new ones — a gap with zero serving Pods.",
  "vi": "Recreate = 'đập nhà cũ xong mới xây nhà mới': xóa TOÀN BỘ Pod cũ rồi mới tạo Pod mới → có khoảng thời gian 0 Pod phục vụ = downtime. Chỉ dùng khi app không chịu được 2 phiên bản song song (vd schema migration bắt buộc).\n• RollingUpdate (A) thay dần không downtime; Blue-green/Canary (C/D) đều chạy song song.",
  "srcDay": 4,
  "topicDay": 21,
  "topic": "Chiến lược Recreate"
 },
 {
  "id": "G12",
  "day": 4,
  "dom4": "Kubernetes Fundamentals",
  "dom": "Workload",
  "src": "hermes-gen",
  "q": "A Job has completions: 6 and parallelism: 2. How does it execute?",
  "opts": [
   "6 Pods all at once",
   "1 Pod at a time until 6 complete",
   "2 Pods at a time until 6 complete in total",
   "6 sequential retries if one fails"
  ],
  "ans": "C",
  "expl": "parallelism limits concurrent Pods; completions sets the total number of successful Pods.",
  "vi": "Job chạy như 'xưởng 2 bàn': parallelism: 2 = tối đa 2 Pod chạy ĐỒNG THỜI; completions: 6 = cần tổng cộng 6 Pod THÀNH CÔNG. Mỗi lúc tối đa 2 Pod chạy song song, lặp cho tới khi đủ 6 success.\n• A bỏ qua parallelism; B là parallelism: 1; D nhầm completions với backoffLimit (số lần retry khi fail).",
  "srcDay": 4,
  "topicDay": 4,
  "topic": "Job completions/parallelism"
 },
 {
  "id": "G13",
  "day": 1,
  "dom4": "Kubernetes Fundamentals",
  "dom": "Architecture",
  "src": "hermes-gen",
  "q": "Which component is the ONLY one that reads from and writes to etcd directly?",
  "opts": [
   "kube-controller-manager",
   "kube-scheduler",
   "kube-apiserver",
   "kubelet"
  ],
  "ans": "C",
  "expl": "All other components go through the API server; etcd is only touched by kube-apiserver.",
  "vi": "etcd là 'két sắt riêng' của kube-apiserver: mọi component khác (scheduler, controller-manager, kubelet, kubectl) đều phải qua CỔNG VÀO apiserver — apiserver validate (authn, authz, admission) rồi mới ghi vào etcd. Kiến trúc này giúp: 1 điểm kiểm soát quyền, validate tập trung, và watch mechanism qua apiserver.\n• A/B/D đều chỉ WATCH apiserver lấy thông tin, không bao giờ đụng etcd.\nĐề hỏi 'persist/store' → etcd; 'validate/process/only access etcd' → apiserver.",
  "srcDay": 2,
  "topicDay": 1,
  "topic": "kube-apiserver và etcd"
 },
 {
  "id": "G14",
  "day": 2,
  "dom4": "Kubernetes Fundamentals",
  "dom": "Architecture",
  "src": "hermes-gen",
  "q": "What happens to running application Pods if the kube-apiserver becomes unavailable?",
  "opts": [
   "All Pods stop immediately",
   "Running Pods keep running; only API operations (create/scale) fail",
   "etcd restarts and Pods reschedule",
   "kubelet restarts all containers"
  ],
  "ans": "B",
  "expl": "Kubernetes is decentralized at runtime: kubelets keep containers alive without the API server; only API-level operations are blocked.",
  "vi": "Control plane chết ≠ app chết. kubelet đã nhận PodSpec rồi tiếp tục chạy container bình thường; Service/kube-proxy vẫn route traffic. Chỉ các thao tác QUA API bị đơ: kubectl, tạo Pod mới, scale, tự sửa lỗi (self-healing) — vì controller không còn nhận update. Đây là tính 'loosely coupled' của K8s.\n• A/D sai hoàn toàn — kubelet độc lập tại chỗ; C sai, etcd không restart theo apiserver.",
  "srcDay": 2,
  "topicDay": 2,
  "topic": "Khi apiserver sập"
 },
 {
  "id": "G15",
  "day": 6,
  "dom4": "Kubernetes Fundamentals",
  "dom": "Architecture",
  "src": "hermes-gen",
  "q": "How does the kube-scheduler decide which node a new Pod lands on?",
  "opts": [
   "It creates the Pod on the node with the fewest Pods, always",
   "It filters feasible nodes (resources, taints, affinity) then scores them and picks the best",
   "It asks etcd which node is least loaded",
   "The kubelet volunteers its node first"
  ],
  "ans": "B",
  "expl": "Scheduling = filter (feasibility: resource requests, taints/tolerations, affinity) then rank (spread, resource balance) and bind.",
  "vi": "Scheduler làm 2 bước: (1) FILTER — loại node không đủ resources cho requests, node bị taint mà Pod không tolerates, node không khớp affinity; (2) SCORE — chấm điểm các node còn lại (cân bằng tải, phân tán replica...), chọn điểm cao nhất rồi BIND Pod vào node đó.\n• A là 1 tiêu chí scoring nhỏ, không phải luật; C sai — scheduler không đọc etcd, nó WATCH apiserver; D sai — kubelet không 'xin' Pod.",
  "srcDay": 2,
  "topicDay": 6,
  "topic": "Scheduler: filter rồi score"
 },
 {
  "id": "G16",
  "day": 1,
  "dom4": "Kubernetes Fundamentals",
  "dom": "Architecture",
  "src": "hermes-gen",
  "q": "What is the primary role of kubelet?",
  "opts": [
   "Selecting the best node for each Pod",
   "Running and monitoring Pods on its node by talking to the container runtime",
   "Storing cluster state",
   "Routing Service traffic"
  ],
  "ans": "B",
  "expl": "kubelet is the node agent: it takes PodSpecs and instructs the container runtime (CRI) to start/stop containers, and reports node/Pod status.",
  "vi": "kubelet = 'quản gia đứng tại node': nhận PodSpec (từ apiserver/watch), bảo container runtime (containerd/CRI-O qua CRI) tạo container, theo dõi sức khỏe (probes), báo cáo status node/Pod về apiserver, và đảm bảo container chạy đúng 'desired state' tại chỗ.\n• A là việc scheduler; C là etcd; D là kube-proxy.\nCặp bẫy số 1 của đề: scheduler CHỌN node, kubelet CHẠY Pod.",
  "srcDay": 2,
  "topicDay": 1,
  "topic": "kubelet"
 },
 {
  "id": "G17",
  "day": 1,
  "dom4": "Kubernetes Fundamentals",
  "dom": "Architecture",
  "src": "hermes-gen",
  "q": "A Deployment specifies 3 replicas but one of its Pods is deleted (e.g. evicted from a failed node). Which component notices and creates a replacement Pod?",
  "opts": [
   "kube-scheduler",
   "kube-apiserver",
   "The ReplicaSet controller inside kube-controller-manager",
   "kube-proxy"
  ],
  "ans": "C",
  "expl": "Controller loops in kube-controller-manager watch actual state vs desired state and reconcile — the ReplicaSet controller creates a replacement for the missing Pod.",
  "vi": "Đây chính là CONTROL LOOP — trái tim Kubernetes: ReplicaSet controller (chạy trong kube-controller-manager) WATCH apiserver, thấy Pod thuộc ReplicaSet của nó bị mất (actual 2 ≠ desired 3) → tạo Pod mới thay thế. Tự sửa lỗi = 'self-healing'. Phân biệt: nếu chỉ CONTAINER crash mà Pod vẫn còn thì kubelet restart container tại chỗ (restartPolicy), không sinh Pod mới.\n• apiserver (B) chỉ nhận/ghi request, không 'hành động'; scheduler (A) chỉ được gọi khi có Pod MỚI cần chọn node (Pod thay thế sau khi controller tạo ra); kube-proxy (D) lo network.",
  "srcDay": 2,
  "topicDay": 1,
  "topic": "ReplicaSet controller trong kube-controller-manager"
 },
 {
  "id": "G18",
  "day": 1,
  "dom4": "Kubernetes Fundamentals",
  "dom": "Architecture",
  "src": "hermes-gen",
  "q": "Which component implements Service rules (iptables/IPVS) on each node?",
  "opts": [
   "kube-apiserver",
   "CoreDNS",
   "kube-proxy",
   "CNI plugin"
  ],
  "ans": "C",
  "expl": "kube-proxy runs on every node and programs packet rules so that traffic to a Service IP reaches one of its ready Pods.",
  "vi": "kube-proxy = 'nhân viên mạng tại mỗi node': theo dõi Services + Endpoints, rồi ghi luật iptables/IPVS để packet gửi tới ClusterIP (IP ảo không thuộc card mạng nào) được bắt và chuyển tới một Pod healthy của Service đó.\n• CoreDNS (B) resolve TÊN → IP; CNI (D) cấp IP cho Pod; apiserver (A) không xử lý data plane.",
  "srcDay": 2,
  "topicDay": 1,
  "topic": "kube-proxy"
 },
 {
  "id": "G19",
  "day": 1,
  "dom4": "Kubernetes Fundamentals",
  "dom": "Architecture",
  "src": "hermes-gen",
  "q": "When you run 'kubectl get pods', which component processes your request first?",
  "opts": [
   "etcd",
   "kube-apiserver",
   "kube-controller-manager",
   "CoreDNS"
  ],
  "ans": "B",
  "expl": "Every kubectl command goes to the API server (front door): authenticate, authorize, then read from etcd.",
  "vi": "kubectl là client HTTP gọi REST API của kube-apiserver. Apiserver: xác thực (authn) → phân quyền (authz) → admission (với ghi) → đọc/ghi etcd → trả kết quả. KHÔNG có đường tắt nào từ kubectl tới etcd.\n• Đề hay hoán vai 'kubectl talks to etcd' — sai, luôn qua apiserver.",
  "srcDay": 2,
  "topicDay": 1,
  "topic": "kube-apiserver nhận request"
 },
 {
  "id": "G20",
  "day": 2,
  "dom4": "Kubernetes Fundamentals",
  "dom": "Architecture",
  "src": "hermes-gen",
  "q": "How do controllers and the scheduler learn about state changes (e.g., a new Pod was created)?",
  "opts": [
   "They poll etcd every few seconds",
   "They receive watch events from kube-apiserver",
   "etcd pushes notifications to each component",
   "kubelet broadcasts changes cluster-wide"
  ],
  "ans": "B",
  "expl": "Components open watch streams on the API server and get pushed events for objects they care about — no etcd access, no polling.",
  "vi": "Watch mechanism = 'đăng ký nhận tin': component mở long-lived watch connection tới apiserver cho loại object mình quan tâm; object đổi thì apiserver đẩy event ngay lập tức. Nhờ vậy: phản ứng tức thì, không polling tốn tài nguyên, và etcd được bảo vệ khỏi truy cập trực tiếp.\n• A/C sai vì component không bao giờ chạm etcd; D sai, kubelet không broadcast.",
  "srcDay": 2,
  "topicDay": 2,
  "topic": "Cơ chế watch"
 },
 {
  "id": "G21",
  "day": 5,
  "dom4": "Kubernetes Fundamentals",
  "dom": "API & Objects",
  "src": "hermes-gen",
  "q": "In Kubernetes, application and infrastructure configuration is primarily managed through which approach?",
  "opts": [
   "Imperative commands run manually on each node",
   "Declarative manifests (YAML/JSON) describing the desired state",
   "Shell scripts stored on the master node",
   "Direct edits inside etcd"
  ],
  "ans": "B",
  "expl": "Kubernetes is declarative: you submit manifests describing desired state; controllers drive the cluster toward it.",
  "vi": "K8s = declarative: anh mô tả KẾT QUẢ muốn có trong YAML/JSON (desired state: 3 replica, image X...), nộp vào apiserver, hệ thống TỰ đưa thực tế về đó. Giống gọi Grab: chỉ nói điểm đến, không chỉ từng ngã rẽ.\n• A imperative = nói từng bước (kubectl run, scale) — có dùng được nhưng khó quản trị khi lớn (không version, không review/audit, khó tái tạo y hệt);\n• D là bẫy chết người: không ai sửa etcd trực tiếp.",
  "srcDay": 5,
  "topicDay": 5,
  "topic": "Declarative manifest"
 },
 {
  "id": "G22",
  "day": 2,
  "dom4": "Kubernetes Fundamentals",
  "dom": "API & Objects",
  "src": "hermes-gen",
  "q": "What does 'reconciliation' mean in Kubernetes?",
  "opts": [
   "Restarting failed Pods every 5 minutes",
   "Continuously comparing actual state with desired state and making corrections",
   "Backing up etcd on a schedule",
   "Rebalancing Pods evenly across nodes"
  ],
  "ans": "B",
  "expl": "Every controller runs a reconcile loop: observe actual, compare with the desired state stored in etcd, act to close the gap.",
  "vi": "Reconciliation = 'robot lau nhà': QUAN SÁT (đọc trạng thái thật) → SO SÁNH với mong muốn → HÀNH ĐỘNG nếu lệch (Pod chết → tạo lại; replica thiếu → scale). Vòng lặp chạy MÃI, không ngừng — đó là lí do K8s 'tự chữa'.\n• A sai: không có chu kỳ '5 phút' nào, tạo lại Pod chỉ là 1 hệ quả của reconcile; C là việc backup etcd (vận hành), không phải reconciliation; D sai: K8s không tự rebalance Pod đang chạy — scheduler chỉ xếp chỗ cho Pod MỚI.",
  "srcDay": 5,
  "topicDay": 2,
  "topic": "Reconciliation / control loop"
 },
 {
  "id": "G23",
  "day": 2,
  "dom4": "Kubernetes Fundamentals",
  "dom": "API & Objects",
  "src": "hermes-gen",
  "q": "A node dies. Pods on it stop running. What brings the system back to the declared state?",
  "opts": [
   "An operator manually restarts the Pods on another node",
   "The scheduler moves the dead Pods to healthy nodes",
   "Controllers detect the failed Pods and create replacements on healthy nodes",
   "etcd restores the lost Pod objects"
  ],
  "ans": "C",
  "expl": "Self-healing: node status changes → controllers see the Pods are gone → new replacement Pods are created and scheduled on healthy nodes.",
  "vi": "Node chết → node lifecycle controller đánh dấu node NotReady (sau grace period) → Pod trên node đó bị evict (taint NoExecute, mặc định chờ khoảng 5 phút) → controller (vd ReplicaSet) thấy thiếu Pod → tạo Pod THAY THẾ → scheduler chọn node khỏe cho Pod mới.\n• B là bẫy hay gặp: scheduler KHÔNG 'di chuyển' Pod — Pod bị trói node bằng nodeName; pod chết là chết, phải có Pod mới.\n• D sai: object trong etcd vẫn còn, không mất; vấn đề là Pod thực không chạy.",
  "srcDay": 5,
  "topicDay": 2,
  "topic": "Node chết, controller tự phục hồi"
 },
 {
  "id": "G24",
  "day": 5,
  "dom4": "Kubernetes Fundamentals",
  "dom": "API & Objects",
  "src": "hermes-gen",
  "q": "What is the key benefit of managing Kubernetes resources declaratively?",
  "opts": [
   "Faster command execution",
   "The full configuration is versionable and reviewable (GitOps foundation), and the system converges to it automatically",
   "It bypasses the API server for better performance",
   "It removes the need for containers"
  ],
  "ans": "B",
  "expl": "Declarative config is a versioned, diffable source of truth — enabling GitOps, audits and automated convergence.",
  "vi": "Declarative cho 3 lợi ích lớn: (1) config là FILE → đưa lên Git, version/diff/review được — nền móng của GitOps; (2) desired state rõ ràng → controller TỰ HỒI về state đó khi lệch; (3) tái tạo môi trường y hệt (apply lại file). Khác hẳn imperative: gõ lệnh tay, không lưu vết, hệ thống không biết 'mong muốn' là gì.\n• A/C/D vô lý theo kiến trúc.",
  "srcDay": 5,
  "topicDay": 5,
  "topic": "Lợi ích của declarative"
 },
 {
  "id": "G25",
  "day": 1,
  "dom4": "Kubernetes Fundamentals",
  "dom": "API & Objects",
  "src": "hermes-gen",
  "q": "What is stored inside etcd?",
  "opts": [
   "Container images and layers",
   "The desired state and status of all API objects (Pods, Services, Deployments...)",
   "Application logs and metrics",
   "Pod filesystem data"
  ],
  "ans": "B",
  "expl": "etcd is the cluster's key-value store holding every API object's spec and status — the single source of truth.",
  "vi": "etcd = 'kho sổ cái' của cluster: mọi API object (Pod, Deployment, Service, Secret, ConfigMap...) tồn tại dưới dạng key-value: spec (anh khai báo) + status (hệ thống ghi lại thực tế). Cluster mất etcd = mất toàn bộ 'bộ nhớ' — vì vậy etcd chạy theo cụm số lẻ member (quorum) + backup định kỳ.\n• A images nằm ở registry; C logs/metrics ở ngoài (Prometheus, Fluentd); D filesystem ở volume node.",
  "srcDay": 5,
  "topicDay": 1,
  "topic": "Nội dung trong etcd"
 },
 {
  "id": "G26",
  "day": 5,
  "dom4": "Kubernetes Fundamentals",
  "dom": "API & Objects",
  "src": "hermes-gen",
  "q": "Which statement about 'kubectl apply' vs 'kubectl create' is correct?",
  "opts": [
   "Both are identical, create is just faster",
   "apply records the last-applied configuration and can evolve objects across edits; create makes a one-shot object and fails if it exists",
   "create stores objects in etcd while apply stores them in YAML only",
   "apply works for Deployments, create only for Pods"
  ],
  "ans": "B",
  "expl": "apply keeps last-applied-configuration for 3-way merge (live, last-applied, new) — repeatable and diff-friendly; create is imperative one-shot.",
  "vi": "apply = 'viết nhật ký': lưu last-applied-configuration vào annotation → lần sửa sau nó 3-way merge (state hiện tại + bản cũ + bản mới) → cập nhật được NHIỀU LẦN, an toàn đưa vào pipeline. create = 'tờ khai một lần': chạy lần 2 gặp 'already exists' là chết. Nguyên tắc: file YAML quay đi quay lại → apply; thao tác nhanh một lần → create.\n• C/D sai kiểu kiến trúc.",
  "srcDay": 5,
  "topicDay": 5,
  "topic": "kubectl apply vs create"
 },
 {
  "id": "G27",
  "day": 5,
  "dom4": "Kubernetes Fundamentals",
  "dom": "API & Objects",
  "src": "hermes-gen",
  "q": "What is a Kubernetes namespace used for?",
  "opts": [
   "Isolating container processes from each other (Linux namespaces)",
   "Grouping and isolating API resources within one cluster for teams/quota/RBAC",
   "Separating cluster nodes into groups",
   "Providing network isolation between Pods"
  ],
  "ans": "B",
  "expl": "A K8s namespace scopes API objects — quotas, RBAC, defaults per team/project — on a shared cluster.",
  "vi": "Namespace K8s = 'phòng ban': chia API objects theo team/dự án (quota tài nguyên riêng, quyền RBAC riêng, phạm vi đặt tên riêng — tên object chỉ cần duy nhất TRONG namespace). VD: namespace 'dev', 'prod' trên cùng cluster.\n• A là bẫy DANH TỪ: Linux namespace (net/mnt/pid...) dành cho CONTAINER bên trong runtime — 2 khái niệm trùng tên khác hệ.\n• D: network isolation là việc NetworkPolicy, không phải namespace (mặc định các namespace vẫn gọi nhau được).",
  "srcDay": 5,
  "topicDay": 5,
  "topic": "Namespace"
 },
 {
  "id": "G28",
  "day": 5,
  "dom4": "Kubernetes Fundamentals",
  "dom": "API & Objects",
  "src": "hermes-gen",
  "q": "Which field in a manifest tells Kubernetes what the object should look like?",
  "opts": [
   "status",
   "spec",
   "metadata.name",
   "kind"
  ],
  "ans": "B",
  "expl": "spec = your declaration (desired state); status is filled in by controllers reporting reality.",
  "vi": "spec = phần ANH VIẾT (mong muốn: replicas: 3, image...). status = phần HỆ THỐNG GHI (thực tế: readyReplicas: 3, conditions...). Controller đọc spec, ngắm status, hành động cho status khớp spec. metadata.name/kind (C/D) chỉ là danh tính, không mô tả hình dáng object.\nCấu trúc manifest: apiVersion + kind + metadata + spec.",
  "srcDay": 5,
  "topicDay": 5,
  "topic": "spec trong manifest"
 },
 {
  "id": "G29",
  "day": 3,
  "dom4": "Kubernetes Fundamentals",
  "dom": "API & Objects",
  "src": "hermes-gen",
  "q": "Labels and selectors in Kubernetes are used to...",
  "opts": [
   "Store encrypted credentials",
   "Filter and group API objects (e.g., a Service selecting its Pods)",
   "Provide RBAC permissions",
   "Name objects uniquely within a namespace"
  ],
  "ans": "B",
  "expl": "Labels are key-value tags; selectors query them — the glue between Services and Pods, Deployments and ReplicaSets.",
  "vi": "Label = 'tag dán lên đồ' (app=web, tier=frontend); selector = 'bộ lọc theo tag'. Toàn hệ thống dựa vào cặp này: Service tìm Pod của nó bằng selector khớp label; Deployment quản ReplicaSet qua label; ReplicaSet quản Pod bằng matchLabels.\n• C là RBAC; D là metadata.name; A là Secret.",
  "srcDay": 5,
  "topicDay": 3,
  "topic": "Labels và selectors"
 },
 {
  "id": "G30",
  "day": 6,
  "dom4": "Kubernetes Fundamentals",
  "dom": "Scheduling",
  "src": "hermes-gen",
  "q": "What does a node taint do?",
  "opts": [
   "Marks a node as unhealthy so no Pod can run there",
   "Repels Pods that do not tolerate it",
   "Reserves the node for the cluster's own components",
   "Limits the resources available to Pods on that node"
  ],
  "ans": "B",
  "expl": "A taint repels: only Pods with a matching toleration can be scheduled on the tainted node.",
  "vi": "Taint = 'bôi hôi node': node dính taint sẽ ĐUỔI mọi Pod không có toleration chịu được mùi đó. Toleration = 'chịu mùi' của Pod. Cặp này hay dùng: dedicate node cho GPU (taint nvidia.com/gpu, Pod ML tolerates), hoặc node control-plane (taint NoSchedule, chỉ component hệ thống tolerated).\n• C gần đúng nhưng không phải định nghĩa taint; A là node NotReady (điều kiện khác); D là LimitRange/limits.",
  "srcDay": 6,
  "topicDay": 6,
  "topic": "Taint"
 },
 {
  "id": "G31",
  "day": 6,
  "dom4": "Kubernetes Fundamentals",
  "dom": "Scheduling",
  "src": "hermes-gen",
  "q": "nodeSelector vs node affinity — which statement is right?",
  "opts": [
   "nodeSelector supports rich operators (In, Exists, weights); node affinity is a simple key-value match",
   "nodeSelector is a simple exact key-value match; node affinity supports expressive operators and preferences",
   "They are aliases for the same feature",
   "node affinity only applies to StatefulSets"
  ],
  "ans": "B",
  "expl": "nodeSelector = simple equality; nodeAffinity = operators (In/NotIn/Exists), required vs preferred rules.",
  "vi": "nodeSelector = 'khớp chìa khóa đơn': label node phải khớp chính xác key=value, không hơn không kém. nodeAffinity = 'chìa khóa thông minh': dùng toán tử (In, NotIn, Exists...), tách 2 mức required (BẮT BUỘC — không node nào khớp thì Pod Pending) và preferred (ƯU TIÊN — có thì tốt, không có cũng xếp chỗ khác).\n• A đảo ngược 2 cái — bẫy hoán vị kinh điển.",
  "srcDay": 6,
  "topicDay": 6,
  "topic": "nodeSelector vs node affinity"
 },
 {
  "id": "G32",
  "day": 6,
  "dom4": "Kubernetes Fundamentals",
  "dom": "Scheduling",
  "src": "hermes-gen",
  "q": "A Pod is stuck in Pending. Scheduling constraints (affinity/taints) and resource requests are all valid. What is the MOST likely remaining cause?",
  "opts": [
   "The container image cannot be pulled",
   "Insufficient cluster capacity or no node satisfies remaining constraints",
   "The Pod has no Service attached",
   "The kubelet on the target node is down"
  ],
  "ans": "B",
  "expl": "Pending = not scheduled: resources cannot fit, or no node passes all filters (taints, affinity, topology).",
  "vi": "Pending nghĩa là scheduler CHƯA TÌM ĐƯỢC node: hoặc tài nguyên còn lại không đủ cho requests, hoặc không node nào vượt qua hết các ràng buộc. Cần describe pod + events để biết cụ thể (FailedScheduling lý do gì).\n• A: kéo image fail thì Pod ĐÃ được gán node rồi, cột STATUS hiện ErrImagePull/ImagePullBackOff chứ không đứng ở Pending; C không liên quan scheduling; D: node có kubelet chết sẽ NotReady và bị scheduler bỏ qua, các node khác vẫn nhận Pod.",
  "srcDay": 6,
  "topicDay": 6,
  "topic": "Pod kẹt Pending"
 },
 {
  "id": "G33",
  "day": 7,
  "dom4": "Kubernetes Fundamentals",
  "dom": "Resource Management",
  "src": "hermes-gen",
  "q": "What do 'requests' vs 'limits' mean for a container's CPU?",
  "opts": [
   "Requests = guaranteed minimum the scheduler reserves; limits = the ceiling where CPU is throttled",
   "Requests = maximum; limits = minimum",
   "Requests are enforced by etcd; limits by the kubelet only",
   "They only matter for StatefulSets"
  ],
  "ans": "A",
  "expl": "requests are reserved (scheduling + QoS), limits cap usage — CPU is throttled at the limit, memory is OOMKilled above it.",
  "vi": "requests = 'ĐẶT CHỖ': scheduler dùng số này tính node nào còn đủ chỗ, Pod được đảm bảo tối thiểu đó. limits = 'TRẦN': vượt CPU limit → throttle (chậm lại chứ không chết); vượt MEMORY limit → OOMKill (container bị giết). QoS class phụ thuộc tỉ lệ requests/limits (Guaranteed = bằng nhau).\n• B đảo 2 khái niệm; C/D sai phạm vi.",
  "srcDay": 7,
  "topicDay": 7,
  "topic": "CPU requests vs limits"
 },
 {
  "id": "G34",
  "day": 7,
  "dom4": "Kubernetes Fundamentals",
  "dom": "Resource Management",
  "src": "hermes-gen",
  "q": "A container keeps getting OOMKilled. What should you increase?",
  "opts": [
   "CPU request",
   "Memory limit",
   "maxSurge",
   "replica count"
  ],
  "ans": "B",
  "expl": "OOMKilled = the container exceeded its memory limit — raise the memory limit (or fix a leak).",
  "vi": "OOMKilled = container ăn RAM vượt limits → kernel giết tiến trình. Cách xử: tăng memory limits (hoặc tìm memory leak trong app). Dấu nhận biết: restart reason 'OOMKilled' trong describe pod. Lưu ý khác CrashLoopBackOff (tự crash do lỗi app/probe).\n• CPU request (A) không liên quan RAM; maxSurge (C) là tham số rollout; replica (D) chỉ nhân bản thêm con cũng bị giết như nhau.",
  "srcDay": 7,
  "topicDay": 7,
  "topic": "OOMKilled → tăng memory limit"
 },
 {
  "id": "G35",
  "day": 7,
  "dom4": "Kubernetes Fundamentals",
  "dom": "Autoscaling",
  "src": "hermes-gen",
  "q": "Which data source does the Horizontal Pod Autoscaler use by default to read CPU/memory usage?",
  "opts": [
   "etcd",
   "Prometheus",
   "metrics-server",
   "cAdvisor on the master node"
  ],
  "ans": "C",
  "expl": "HPA reads the metrics-server (which scrapes kubelet/cAdvisor summary APIs); custom metrics can come from elsewhere, e.g. Prometheus Adapter.",
  "vi": "HPA mặc định hỏi METRICS-SERVER — một service thu thập usage (CPU/RAM per Pod) từ kubelet (cAdvisor API) rồi expose qua Metrics API cho HPA và 'kubectl top'. Muốn scale theo custom metrics (QPS...) thì ghép Prometheus Adapter — nhưng default thì là metrics-server.\n• B bẫy hay gặp: Prometheus là hệ giám sát riêng, HPA không đọc trực tiếp.",
  "srcDay": 7,
  "topicDay": 7,
  "topic": "HPA dùng metrics-server"
 },
 {
  "id": "G36",
  "day": 7,
  "dom4": "Kubernetes Fundamentals",
  "dom": "Autoscaling",
  "src": "hermes-gen",
  "q": "Traffic doubles and Pods are at 100% CPU. Which scaling approach adds more Pod replicas?",
  "opts": [
   "VPA",
   "HPA",
   "Cluster Autoscaler",
   "StorageClass"
  ],
  "ans": "B",
  "expl": "HPA scales the number of Pod replicas from observed metrics (CPU, memory, custom).",
  "vi": "HPA = 'thuê thêm người': thấy CPU trung bình vượt target → tăng desired replicas của Deployment → Pod mới sinh ra gánh traffic. Ngược tải thì scale xuống.\n• VPA (A) = 'đổi bàn lớn hơn': sửa requests/limits của mỗi Pod (không thêm con); Cluster Autoscaler (C) = 'xây thêm tầng': thêm NODE khi Pod Pending thiếu tài nguyên — 3 tầng autoscaling khác nhau, nhớ mẹo 'HPA người - VPA bàn - CA nhà'.",
  "srcDay": 7,
  "topicDay": 7,
  "topic": "HPA thêm replica"
 },
 {
  "id": "G37",
  "day": 7,
  "dom4": "Kubernetes Fundamentals",
  "dom": "Autoscaling",
  "src": "hermes-gen",
  "q": "Pods are Pending with 'Insufficient CPU' on every node. What solves it?",
  "opts": [
   "Increase the Pod memory limits",
   "Cluster Autoscaler / adding nodes",
   "Switch the Service to NodePort",
   "Add a liveness probe"
  ],
  "ans": "B",
  "expl": "When no existing node can fit the requests, you need more capacity — Cluster Autoscaler (or Karpenter) adds nodes.",
  "vi": "Pending + 'Insufficient CPU' = cluster hết chỗ vật lý: mọi node đều không đủ CPU trống cho requests của Pod. Cách giải: thêm node (Cluster Autoscaler tự thêm khi thấy Pod Pending do thiếu resource; Karpenter còn chọn đúng cỡ node luôn).\n• A tăng memory không giúp CPU; C/D không liên quan scheduling.",
  "srcDay": 7,
  "topicDay": 7,
  "topic": "Cluster Autoscaler"
 },
 {
  "id": "G38",
  "day": 8,
  "dom4": "Kubernetes Fundamentals",
  "dom": "Containerization",
  "src": "hermes-gen",
  "q": "Which Linux feature LIMITS the resources (CPU, memory) a container can use?",
  "opts": [
   "namespaces",
   "cgroups",
   "union filesystem",
   "chroot"
  ],
  "ans": "B",
  "expl": "control groups (cgroups) cap CPU/memory/IO per container; namespaces isolate the view.",
  "vi": "Câu kinh điển về cặp đôi: NAMESPACE = 'TẤM MÀN' che tầm nhìn (container thấy network/mount/PID riêng của mình); CGROUPS = 'DÂY THẮT' tài nguyên (giới hạn CPU, RAM container được dùng). Container = MÀN + DÂY, thiếu 1 trong 2 không phải container hoàn chỉnh.\n• A là nửa còn lại của cặp — đề thường đưa 2 option này để tráo; C union fs tạo image layer; D chỉ đổi gốc thư mục.",
  "srcDay": 8,
  "topicDay": 8,
  "topic": "cgroups giới hạn tài nguyên"
 },
 {
  "id": "G39",
  "day": 8,
  "dom4": "Kubernetes Fundamentals",
  "dom": "Containerization",
  "src": "hermes-gen",
  "q": "What isolates a container's process view (its own network stack, mount points, process tree)?",
  "opts": [
   "cgroups",
   "Linux namespaces",
   "containerd",
   "OCI hooks"
  ],
  "ans": "B",
  "expl": "namespaces (net, mnt, pid, uts, ipc, user) give each container its isolated view of the system.",
  "vi": "Namespace trả lời câu 'container THẤY gì': network stack riêng (IP, port riêng), mount riêng, PID tree riêng (container thấy tiến trình của nó là PID 1). 6 loại hay gặp: net, mnt, pid, uts, ipc, user.\n• cgroups (A) trả lời 'container ĐƯỢC DÙNG BAO NHIÊU' — 2 câu hỏi khác nhau, học chéo là sai.",
  "srcDay": 8,
  "topicDay": 8,
  "topic": "Linux namespaces"
 },
 {
  "id": "G40",
  "day": 8,
  "dom4": "Kubernetes Fundamentals",
  "dom": "Containerization",
  "src": "hermes-gen",
  "q": "A container image and a running container differ how?",
  "opts": [
   "Images are writable; containers are read-only",
   "The image is read-only layers; a running container adds a thin writable layer on top",
   "Containers are stored in registries; images run on nodes",
   "There is no difference"
  ],
  "ans": "B",
  "expl": "An image = stacked read-only layers; starting a container adds a writable layer — all containers share the same read-only layers beneath.",
  "vi": "Image = 'xếp lớp read-only' (mỗi lệnh Dockerfile tạo 1 layer, dùng chung khi nhiều container cùng image). Chạy container = 'đắp thêm 1 lớp writable mỏng' trên đỉnh — ghi xóa chỉ nằm trong lớp này, container chết thì lớp writable mất, image nguyên vẹn. Đây là lí do container 'chỉ đọc' app nhưng vẫn ghi được temp.\n• A đảo ngược; C đảo ngược (image nằm registry, container chạy trên node).",
  "srcDay": 8,
  "topicDay": 8,
  "topic": "Image vs container"
 },
 {
  "id": "G41",
  "day": 8,
  "dom4": "Kubernetes Fundamentals",
  "dom": "Containerization",
  "src": "hermes-gen",
  "q": "What is the role of a container registry (e.g., Docker Hub)?",
  "opts": [
   "Build images from source code",
   "Store and distribute versioned container images",
   "Run containers securely",
   "Collect container logs"
  ],
  "ans": "B",
  "expl": "Registries store versioned images (tags) and serve them for 'pull' by any node — the distribution point.",
  "vi": "Registry = 'kho phân phối ảnh': lưu image theo tag (app:v1, app:v2...), node nào cần thì docker pull/kubelet pull về chạy. Build là việc CI (A); chạy container là runtime (containerd) (C); logs là Fluentd (D).\nĐề KCNA hay hỏi tag: mặc định pull 'latest' — production nên PIN version rõ ràng.",
  "srcDay": 8,
  "topicDay": 8,
  "topic": "Container registry"
 },
 {
  "id": "G42",
  "day": 8,
  "dom4": "Kubernetes Fundamentals",
  "dom": "Containerization",
  "src": "hermes-gen",
  "q": "After the dockershim deprecation, which runtimes does Kubernetes talk to via CRI?",
  "opts": [
   "Docker Swarm and Mesos",
   "containerd and CRI-O",
   "Hyper-V and KVM",
   "podman and buildah only"
  ],
  "ans": "B",
  "expl": "Kubernetes uses the CRI; containerd and CRI-O are the standard compliant runtimes (dockershim removed in 1.24).",
  "vi": "CRI (Container Runtime Interface) = 'ổ cắm chuẩn' giữa kubelet và runtime. Kể từ K8s 1.24 bỏ dockershim, 2 runtime chuẩn là CONTAINERD (đi kèm Docker, phổ biến nhất) và CRI-O (dự án CNCF). Docker Desktop ngày nay cũng chạy containerd bên dưới.\n• Khác C: Hyper-V/KVM là VM hypervisor, không phải container runtime.",
  "srcDay": 8,
  "topicDay": 8,
  "topic": "CRI runtime: containerd, CRI-O"
 },
 {
  "id": "G43",
  "day": 8,
  "dom4": "Kubernetes Fundamentals",
  "dom": "Containerization",
  "src": "hermes-gen",
  "q": "Why does the same container image run identically on a laptop and on a cluster node?",
  "opts": [
   "Because Docker copies the OS into every image",
   "Because the image packages app + dependencies, and the container runtime provides an isolated, portable user-space environment",
   "Because Kubernetes translates the image per platform",
   "Because nodes always use the same Linux distribution"
  ],
  "ans": "B",
  "expl": "Images bundle app + libs + runtime userland; the kernel is shared with the host — same image, same behavior (on compatible architectures).",
  "vi": "Giá trị cốt lõi của container = 'chuyển nhà nguyên phòng': image đóng gói app + thư viện + mọi dependency, runtime dựng môi trường cô lập giống hệt mọi nơi. Câu 'runs consistently across environments' → container image.\n• A: image KHÔNG chép kernel/OS đầy đủ (khác VM); C/D sai bản chất.",
  "srcDay": 8,
  "topicDay": 8,
  "topic": "Image và tính portable của container"
 },
 {
  "id": "G44",
  "day": 9,
  "dom4": "Kubernetes Fundamentals",
  "dom": "Administration",
  "src": "hermes-gen",
  "q": "Which command shows detailed events explaining why a Pod cannot start?",
  "opts": [
   "kubectl describe pod <pod>",
   "kubectl get pods -o wide",
   "kubectl logs <pod>",
   "kubectl top pod"
  ],
  "ans": "A",
  "expl": "describe aggregates object spec + status + recent Events (FailedScheduling, ImagePullBackOff, probe failures...).",
  "vi": "kubectl describe pod = 'bệnh án đầy đủ': spec + status + EVENTS cuối trang — sự kiện nào xảy ra với Pod (Pull image fail, probe fail, schedule fail kèm lý do). Troubleshooting luôn bắt đầu từ đây.\n• logs (C) là stdout của CONTAINER — container chưa chạy nổi thì không có log; top (D) là tài nguyên; get -o wide (B) chỉ tóm tắt.",
  "srcDay": 9,
  "topicDay": 9,
  "topic": "kubectl describe xem events"
 },
 {
  "id": "G45",
  "day": 17,
  "dom4": "Kubernetes Fundamentals",
  "dom": "Administration",
  "src": "hermes-gen",
  "q": "A Pod shows ImagePullBackOff. What are the usual causes?",
  "opts": [
   "Wrong image name/tag or missing registry credentials (private registry)",
   "Insufficient cluster CPU",
   "A failing liveness probe",
   "Full node disk on the container layer"
  ],
  "ans": "A",
  "expl": "ImagePullBackOff = the kubelet cannot pull: bad image reference, missing tag, or no imagePullSecrets for a private registry.",
  "vi": "ImagePullBackOff = 'kéo hàng không được': (1) tên image/tag sai (404), (2) registry PRIVATE mà Pod không có imagePullSecrets (401), (3) tag không tồn tại. Node thử pull, fail, backoff tăng dần.\n• B ra Pending/FailedScheduling; C ra CrashLoopBackOff; D ra Evicted.",
  "srcDay": 9,
  "topicDay": 17,
  "topic": "ImagePullBackOff"
 },
 {
  "id": "G46",
  "day": 11,
  "dom4": "Container Orchestration",
  "dom": "Networking",
  "src": "hermes-gen",
  "q": "Which Service type gives a stable virtual IP reachable ONLY from inside the cluster?",
  "opts": [
   "NodePort",
   "ClusterIP",
   "LoadBalancer",
   "ExternalName"
  ],
  "ans": "B",
  "expl": "ClusterIP (the default) provides an internal VIP + DNS name reachable only within the cluster.",
  "vi": "ClusterIP = 'số máy lẻ nội bộ': IP ảo ổn định + DNS (ten-service.namespace.svc.cluster.local), chỉ các thành viên TRONG cluster gọi được — ngoài vào không tới. Keyword quyết định: 'stable INTERNAL IP'.\n• NodePort (A) mở cửa cho NGOÀI qua port 30000-32767 trên mọi node; LoadBalancer (C) xin cloud LB hứng traffic ngoài; ExternalName (D) chỉ là DNS CNAME trỏ tên ngoài.",
  "srcDay": 11,
  "topicDay": 11,
  "topic": "Service ClusterIP"
 },
 {
  "id": "G47",
  "day": 11,
  "dom4": "Container Orchestration",
  "dom": "Networking",
  "src": "hermes-gen",
  "q": "The valid port range for a NodePort Service is...",
  "opts": [
   "1-1024",
   "30000-32767",
   "65536+",
   "8080-9090"
  ],
  "ans": "B",
  "expl": "NodePort allocates from 30000-32767 by default (configurable range for the apiserver).",
  "vi": "NodePort = 'mở cửa sổ trên mỗi node': port nằm trong khoảng MẶC ĐỊNH 30000-32767 — con số nên thuộc lòng, đề hỏi trực tiếp. Bên ngoài gọi <NodeIP>:<NodePort> → traffic được chuyển tới Pod của Service.\n• Service vẫn có ClusterIP nội bộ đi kèm; NodePort là mở rộng cho truy cập ngoài khi chưa có LoadBalancer/Ingress.",
  "srcDay": 11,
  "topicDay": 11,
  "topic": "Dải port NodePort"
 },
 {
  "id": "G48",
  "day": 11,
  "dom4": "Container Orchestration",
  "dom": "Networking",
  "src": "hermes-gen",
  "q": "Which Service type causes Kubernetes to provision an external load balancer from the cloud provider?",
  "opts": [
   "ClusterIP",
   "NodePort",
   "LoadBalancer",
   "Ingress"
  ],
  "ans": "C",
  "expl": "LoadBalancer requests the cloud provider (AWS ELB, Azure LB...) for an external LB targeting the Service's NodePorts.",
  "vi": "LoadBalancer = 'thuê bảo vệ đứng ngoài đường': cloud provider (AWS/GCP/Azure) TỰ TẠO một LB thật bên ngoài, gắn external IP, đẩy traffic về NodePort của Service trên các node. Chỉ có ý nghĩa trên cloud có tích hợp; on-prem không có sẵn LB (EXTERNAL-IP treo <pending>, trừ khi cài thêm giải pháp như MetalLB).\n• Ingress (D) không phải Service type — nó là resource L7 riêng, cần Ingress Controller.",
  "srcDay": 11,
  "topicDay": 11,
  "topic": "Service LoadBalancer"
 },
 {
  "id": "G49",
  "day": 11,
  "dom4": "Container Orchestration",
  "dom": "Networking",
  "src": "hermes-gen",
  "q": "What fully-qualified domain name resolves a Service 'api' in namespace 'payments' inside the cluster?",
  "opts": [
   "api.payments.com",
   "api.payments.svc.cluster.local",
   "payments.api.cluster.svc",
   "api.svc.payments.local"
  ],
  "ans": "B",
  "expl": "Cluster DNS format: <service>.<namespace>.svc.cluster.local — provided by CoreDNS.",
  "vi": "Format CHUẨN phải thuộc: service.namespace.svc.cluster.local (vd api.payments.svc.cluster.local). Cùng namespace gọi được rút gọn 'api'. CoreDNS là component serve DNS này.\n• A/D sai format; C đảo thứ tự. Bẫy: đề đổi vị trí namespace/service để tráo.",
  "srcDay": 11,
  "topicDay": 11,
  "topic": "Service DNS FQDN"
 },
 {
  "id": "G50",
  "day": 4,
  "dom4": "Container Orchestration",
  "dom": "Networking",
  "src": "hermes-gen",
  "q": "A Pod fails its readiness probe. What happens?",
  "opts": [
   "The container is restarted",
   "The Pod is removed from the Service's endpoints (no traffic), but keeps running",
   "The Pod is deleted",
   "The node is drained"
  ],
  "ans": "B",
  "expl": "Readiness gates traffic: a failing probe removes the Pod from endpoints while the container keeps running.",
  "vi": "Readiness = 'đủ khỏe NHẬN KHÁCH chưa?': fail → Pod bị rút khỏi danh sách endpoints của Service (traffic ngừng đổ vào) nhưng container vẫn chạy nguyên — app 'sống mà chưa muốn nhận việc' (vd đang khởi động cache).\n• A là LIVENESS (fail → restart container — 'còn thở không, không thì giết làm lại'); C/D quá tay.\nCặp liveness/readiness là câu hỏi quan trọng nhất về probes.",
  "srcDay": 11,
  "topicDay": 4,
  "topic": "Readiness probe"
 },
 {
  "id": "G51",
  "day": 11,
  "dom4": "Container Orchestration",
  "dom": "Networking",
  "src": "hermes-gen",
  "q": "A Service with 'clusterIP: None' (headless service) is typically used with...",
  "opts": [
   "Ingress controllers",
   "StatefulSets needing per-Pod DNS names",
   "DaemonSet log agents",
   "NetworkPolicies"
  ],
  "ans": "B",
  "expl": "A headless Service returns the Pod IPs themselves (one DNS entry per Pod) instead of a virtual IP — used by StatefulSets for stable per-Pod DNS.",
  "vi": "Headless = 'Service không đầu' (không ClusterIP): DNS query trả về IP từng POD (web-0.nginx..., web-1.nginx...) thay vì 1 IP ảo. StatefulSet cần đúng vậy: client phải gọi THẲNG Pod db-0 chứ không cần IP chung cân bằng tải.\n• Pod StatefulSet kết hợp headless Service = cặp kinh điển trong đề.",
  "srcDay": 11,
  "topicDay": 11,
  "topic": "Headless Service + StatefulSet"
 },
 {
  "id": "G52",
  "day": 12,
  "dom4": "Container Orchestration",
  "dom": "Networking",
  "src": "hermes-gen",
  "q": "Which component is responsible for giving each Pod its own IP address?",
  "opts": [
   "kube-apiserver",
   "The CNI plugin (Calico, Cilium...)",
   "CoreDNS",
   "kube-proxy"
  ],
  "ans": "B",
  "expl": "The Container Network Interface plugin sets up Pod networking: IP allocation, overlay/underlay, and often NetworkPolicy enforcement.",
  "vi": "CNI = 'bộ phận sinh ra cho Pod có IP riêng': plugin (Calico, Cilium, Flannel...) cấp IP, dựng kết nối Pod-to-Pod across nodes, nhiều plugin còn enforce NetworkPolicy. Yêu cầu mạng K8s: mọi Pod IP gọi được mọi Pod khác (flat network), không NAT nội bộ.\n• CoreDNS (C) phân giải tên; kube-proxy (D) lo rule Service; apiserver (A) không đụng data plane network.",
  "srcDay": 12,
  "topicDay": 12,
  "topic": "CNI plugin cấp Pod IP"
 },
 {
  "id": "G53",
  "day": 12,
  "dom4": "Container Orchestration",
  "dom": "Networking",
  "src": "hermes-gen",
  "q": "Kubernetes networking model requires that...",
  "opts": [
   "Pods communicate only through the API server",
   "Every Pod can reach every other Pod without NAT",
   "Services must use NodePort",
   "Pods on different nodes cannot talk directly"
  ],
  "ans": "B",
  "expl": "The K8s network model: flat Pod-to-Pod reachability across nodes without NAT — implemented by the CNI.",
  "vi": "Mô hình mạng K8s = 'mọi Pod thấy mọi Pod': mỗi Pod 1 IP, Pod-gọi-Pod trực tiếp KHÔNG NAT, bất kể node nào — CNI lo phần khó (overlay/routing). Nhờ vậy app không cần biết Pod đang ở đâu.\n• A/D ngược hoàn toàn với mô hình; C chỉ là 1 loại Service.",
  "srcDay": 12,
  "topicDay": 12,
  "topic": "Kubernetes network model"
 },
 {
  "id": "G54",
  "day": 13,
  "dom4": "Container Orchestration",
  "dom": "Ingress",
  "src": "hermes-gen",
  "q": "What does an Ingress resource provide?",
  "opts": [
   "A TCP/UDP load balancer for arbitrary ports",
   "HTTP/HTTPS (layer 7) routing of external traffic to Services by host and path",
   "Cluster-internal DNS records",
   "Storage routing"
  ],
  "ans": "B",
  "expl": "Ingress = L7 rules: route external HTTP(S) by hostname/path to different Services — one entry point, TLS termination.",
  "vi": "Ingress = 'cổng chính + bảng chỉ đường': 1 điểm vào HTTP/HTTPS từ ngoài, chia theo HOST (app.example.com) và PATH (/api → Service A, /web → Service B), kèm TLS termination. Keyword: 'layer 7', 'host/path', 'route external HTTP traffic'.\n• A là LoadBalancer (L4); C là CoreDNS; D không có khái niệm này.",
  "srcDay": 13,
  "topicDay": 13,
  "topic": "Ingress L7 routing"
 },
 {
  "id": "G55",
  "day": 13,
  "dom4": "Container Orchestration",
  "dom": "Ingress",
  "src": "hermes-gen",
  "q": "An Ingress resource alone does nothing. What is required to make it work?",
  "opts": [
   "A ClusterIP Service named 'ingress'",
   "An Ingress Controller (e.g. NGINX Ingress Controller, Traefik)",
   "A CNI plugin that supports layer 7",
   "Enabling RBAC for the Ingress object"
  ],
  "ans": "B",
  "expl": "The Ingress resource is only rules; an Ingress Controller watches them and configures a real proxy/LB.",
  "vi": "Ingress resource = 'bản vẽ'; Ingress Controller = 'thợ xây' — NGINX/Traefik/HAProxy chạy trong cluster, WATCH các Ingress object rồi nạp rule vào proxy thật, nhận traffic ngoài vào. Không có controller thì Ingress chỉ là data nằm im trong etcd.\n• Đây là cặp từ đề rất hay tách bạch: resource ≠ controller.",
  "srcDay": 13,
  "topicDay": 13,
  "topic": "Ingress Controller"
 },
 {
  "id": "G56",
  "day": 14,
  "dom4": "Container Orchestration",
  "dom": "Storage",
  "src": "hermes-gen",
  "q": "Which object is a user's/application's REQUEST for storage (e.g., '10Gi, RWO')?",
  "opts": [
   "PersistentVolume",
   "PersistentVolumeClaim",
   "StorageClass",
   "emptyDir"
  ],
  "ans": "B",
  "expl": "The PVC is the claim/request; it binds to a PV that satisfies it (size, access modes, class).",
  "vi": "PVC = 'phiếu mượn đĩa': app khai báo nhu cầu (10Gi, ReadWriteOnce, class 'fast') — không cần biết đĩa thật ở đâu. PV = 'ổ đĩa trong kho' đáp ứng phiếu. Pod mount PHIẾU (PVC), không mount trực tiếp PV.\n• StorageClass (C) là 'loại đĩa' để cắt tự động (dynamic provisioning); emptyDir (D) là volume tạm chết theo Pod.",
  "srcDay": 14,
  "topicDay": 14,
  "topic": "PersistentVolumeClaim"
 },
 {
  "id": "G57",
  "day": 14,
  "dom4": "Container Orchestration",
  "dom": "Storage",
  "src": "hermes-gen",
  "q": "What does 'dynamic provisioning' of storage require?",
  "opts": [
   "An operator manually creating PVs",
   "A StorageClass with a provisioner (e.g., EBS, Ceph)",
   "A StatefulSet with volumeClaimTemplates",
   "etcd backup"
  ],
  "ans": "B",
  "expl": "A StorageClass names a provisioner; when a PVC of that class is created, the provisioner cuts a matching PV automatically.",
  "vi": "Dynamic provisioning = 'đặt đĩa online': PVC chỉ rõ storageClassName → provisioner (CSI driver của EBS/Ceph/Longhorn...) TỰ TẠO volume trên hạ tầng thật rồi bind. Trước thời dynamic, admin phải tay tạo từng PV (static) — mệt.\n• C: volumeClaimTemplates của StatefulSet là CÁCH mỗi Pod có PVC riêng, vẫn cần StorageClass phía dưới để provision.",
  "srcDay": 14,
  "topicDay": 14,
  "topic": "StorageClass dynamic provisioning"
 },
 {
  "id": "G58",
  "day": 14,
  "dom4": "Container Orchestration",
  "dom": "Storage",
  "src": "hermes-gen",
  "q": "What does the ReadWriteOnce (RWO) access mode mean?",
  "opts": [
   "The volume can be mounted read-write by many nodes at once",
   "The volume is read-write mounted by ONE node at a time (Pods on that node can share it)",
   "The volume can only be written once ever",
   "The volume is read-only cluster-wide"
  ],
  "ans": "B",
  "expl": "RWO: single-node read-write mount — multiple Pods on the SAME node can use it, not Pods across nodes.",
  "vi": "RWO = 'chìa khóa duy nhất': volume chỉ được mount read-write trên MỘT node tại một thời điểm — các Pod CÙNG node đó dùng chung được, Pod ở node khác thì không. RWX (ReadWriteMany) = nhiều node cùng lúc (cần NFS/CephFS); ROX = nhiều node chỉ đọc.\n• A chính là RWX (đảo bẫy); C/D là hiểu sai từ chữ.",
  "srcDay": 14,
  "topicDay": 14,
  "topic": "Access mode RWO"
 },
 {
  "id": "G59",
  "day": 14,
  "dom4": "Container Orchestration",
  "dom": "Storage",
  "src": "hermes-gen",
  "q": "Two containers in the same Pod need to share temporary files during the Pod's lifetime only. Which volume type fits?",
  "opts": [
   "PersistentVolumeClaim",
   "emptyDir",
   "hostPath",
   "ConfigMap volume"
  ],
  "ans": "B",
  "expl": "emptyDir is a scratch volume scoped to the Pod's lifetime — perfect for intra-Pod sharing, gone when the Pod dies.",
  "vi": "emptyDir = 'thùng giấy tạm': sinh ra khi Pod sinh, mất trắng khi Pod chết (Pod bị dời node = mất data). Dùng cho cache/scratch/file trung gian giữa các container cùng Pod (chính là sidecar pattern trao file).\n• PVC (A) sống qua nhiều Pod; hostPath (C) móc filesystem NODE — rủi ro bảo mật, chỉ dùng cho công cụ quản trị.",
  "srcDay": 14,
  "topicDay": 14,
  "topic": "emptyDir volume"
 },
 {
  "id": "G60",
  "day": 15,
  "dom4": "Container Orchestration",
  "dom": "Security",
  "src": "hermes-gen",
  "q": "What identity does a Pod use when calling the Kubernetes API?",
  "opts": [
   "The user account of whoever deployed it",
   "Its ServiceAccount",
   "The kubelet's certificate",
   "root inside the container"
  ],
  "ans": "B",
  "expl": "Every Pod runs as a ServiceAccount (default: 'default' in its namespace) — RBAC can then scope exactly what those Pods may do.",
  "vi": "ServiceAccount = 'thẻ nhân viên cho Pod': Pod gọi apiserver thì danh tính là SA của namespace nó chạy (mặc định SA 'default' — gần như không quyền gì). Best practice: tạo SA riêng cho app, gắn Role cần thiết, không dùng default. Secrets cũng có thể mount theo SA (imagePullSecrets...).\n• A/D không liên quan; C là danh tính NODE, khác tầng.",
  "srcDay": 15,
  "topicDay": 15,
  "topic": "ServiceAccount"
 },
 {
  "id": "G61",
  "day": 15,
  "dom4": "Container Orchestration",
  "dom": "Security",
  "src": "hermes-gen",
  "q": "Which RBAC objects work at the CLUSTER level (not namespace)?",
  "opts": [
   "Role and RoleBinding",
   "ClusterRole and ClusterRoleBinding",
   "Role and ClusterRoleBinding only",
   "LimitRange and ResourceQuota"
  ],
  "ans": "B",
  "expl": "ClusterRole defines cluster-wide permissions; ClusterRoleBinding binds them to subjects across all namespaces.",
  "vi": "Cặp đối xứng: Role (quyền trong 1 namespace) + RoleBinding (gắn vào user/SA). ClusterRole (quyền toàn cluster hoặc cluster-scoped resources như nodes) + ClusterRoleBinding (gắn toàn cluster). Lưu ý lai: ClusterRole vẫn có thể được RoleBinding gắn CHỈ trong 1 namespace (pattern hay thi).\n• D là quota objects, không phải RBAC.",
  "srcDay": 15,
  "topicDay": 15,
  "topic": "ClusterRole, ClusterRoleBinding"
 },
 {
  "id": "G62",
  "day": 16,
  "dom4": "Container Orchestration",
  "dom": "Security",
  "src": "hermes-gen",
  "q": "Which object controls which Pods may talk to which Pods over the network?",
  "opts": [
   "NetworkPolicy",
   "RBAC Role",
   "Ingress",
   "Secret"
  ],
  "ans": "A",
  "expl": "NetworkPolicy is a firewall for Pod-to-Pod traffic (allow/deny by label selectors, ports) — requires a CNI that enforces it.",
  "vi": "NetworkPolicy = 'lưới rèm giữa các phòng': chọn Pod theo label, quy định được nói chuyện với ai (ingress/egress rule). Mặc định K8s cho phép MỌI Pod nói MỌI Pod — muốn chặn phải áp NetworkPolicy, và CNI phải hỗ trợ (Calico/Cilium có, Flannel thuần không).\n• B là quyền API; C là L7 route; D là credential.",
  "srcDay": 16,
  "topicDay": 16,
  "topic": "NetworkPolicy"
 },
 {
  "id": "G63",
  "day": 16,
  "dom4": "Container Orchestration",
  "dom": "Security",
  "src": "hermes-gen",
  "q": "Why is a Kubernetes Secret NOT considered securely encrypted by default?",
  "opts": [
   "Secrets are stored in plaintext in etcd (base64 is encoding, not encryption)",
   "Secrets cannot be mounted into Pods",
   "Secrets require Docker Hub login",
   "Secrets are only readable by cluster admins"
  ],
  "ans": "A",
  "expl": "Secret values are base64-encoded in etcd — trivially reversible; enable EncryptionConfiguration (encryption at rest) and RBAC to actually protect them.",
  "vi": "Base64 ≠ mã hóa: nó chỉ là ENCODE, ai cũng decode được trong 1 giây, không cần khóa. Secret mặc định nằm trong etcd chỉ base64 → ai đọc được etcd là lộ. Phòng thủ thật: bật encryption at rest (EncryptionConfiguration), siết RBAC ai được read secret, và hạn chế secret vào env (nên mount file).\n• Đề ưa chữ 'base64 encoded, not encrypted' — đúng luôn là option nói vậy.",
  "srcDay": 16,
  "topicDay": 16,
  "topic": "Secret base64 không mã hóa"
 },
 {
  "id": "G64",
  "day": 4,
  "dom4": "Kubernetes Fundamentals",
  "dom": "Probes",
  "src": "hermes-gen",
  "q": "A liveness probe keeps failing on an unhealthy container. What does Kubernetes do?",
  "opts": [
   "Removes the Pod from Service endpoints",
   "Restarts the container",
   "Scales the Deployment down",
   "Evicts the Pod from the node"
  ],
  "ans": "B",
  "expl": "Liveness failure = the container is deemed stuck/dead — kubelet kills and restarts it.",
  "vi": "Liveness = 'còn THỞ không?': fail → kubelet RESTART container (như rút ổ cắm cắm lại). Nếu app cứ fail → restart vòng vòng → CrashLoopBackOff (backoff tăng dần 10s, 20s, 40s...).\n• A là readiness; C/D không phải phản ứng với probe.",
  "srcDay": 4,
  "topicDay": 4,
  "topic": "Liveness probe"
 },
 {
  "id": "G65",
  "day": 4,
  "dom4": "Kubernetes Fundamentals",
  "dom": "Probes",
  "src": "hermes-gen",
  "q": "Your app takes 90 seconds to warm up its cache on start and keeps getting restarted by the liveness probe. What is the best fix?",
  "opts": [
   "Increase the liveness probe interval only",
   "Add a startupProbe that delays liveness/readiness checks until the app is up",
   "Remove all probes",
   "Increase replicas"
  ],
  "ans": "B",
  "expl": "A startup probe holds off the other probes until the app signals it has finished booting — built exactly for slow-starting apps.",
  "vi": "startupProbe = 'đợi em dậy đã': chỉ khi startup probe pass thì liveness/readiness mới bắt đầu chạy. App khởi động 90s → startup probe failureThreshold x period đủ dài (vd 30x5s=150s) → hết bị giết oan khi chưa dậy. Đây là cách CHUẨN thay vì cộng liveness delay thủ công.\n• C bỏ probe = mất self-healing; D không giải quyết.",
  "srcDay": 4,
  "topicDay": 4,
  "topic": "startupProbe"
 },
 {
  "id": "G66",
  "day": 17,
  "dom4": "Container Orchestration",
  "dom": "Troubleshooting",
  "src": "hermes-gen",
  "q": "A Pod status shows CrashLoopBackOff. What is actually happening?",
  "opts": [
   "The node is out of disk and evicted the Pod",
   "The container starts, crashes, and is restarted with increasing backoff (app error or failing probe)",
   "The image cannot be downloaded",
   "The scheduler cannot find a node"
  ],
  "ans": "B",
  "expl": "CrashLoopBackOff = repeated start-crash-restart cycles with exponential backoff — usually an app bug, bad config, or a failing liveness probe.",
  "vi": "CrashLoopBackOff = 'chết đi sống lại': container start → chết ngay (lỗi app, env thiếu, config sai, liveness probe fail) → kubelet restart với backoff tăng dần (10s→20s→40s→...). Debug: kubectl logs --previous xem log lần chết TRƯỚC, describe pod xem restart count + lý do (OOMKilled hay probe).\n• A là Evicted (bị đuổi vì resource pressure); C là ImagePullBackOff; D là Pending.",
  "srcDay": 17,
  "topicDay": 7,
  "topic": "CrashLoopBackOff"
 },
 {
  "id": "G67",
  "day": 21,
  "dom4": "Application Delivery",
  "dom": "Rollout",
  "src": "hermes-gen",
  "q": "During a rolling update, which parameter controls how many Pods may be DOWN (unavailable) at the same time?",
  "opts": [
   "maxSurge",
   "maxUnavailable",
   "replicas",
   "minReadySeconds"
  ],
  "ans": "B",
  "expl": "maxUnavailable = how many Pods below the desired count may be missing during the rollout; maxSurge = extra Pods allowed above it.",
  "vi": "Cặp sinh đôi hay tráo: maxSURGE = được phép VƯỢT LÊN thêm bao nhiêu Pod (extra, đợt cũ+ mới chồng nhau — update nhanh nhưng tốn tài nguyên); maxUNAVAILABLE = được phép THIẾU xuống bao nhiêu Pod (tiết kiệm chỗ nhưng có lúc giảm capacity). Mặc định cả hai 25%.\nMẹo: S = Soar (bay lên, dư); U = Under (rơi xuống, thiếu).\n• minReadySeconds (D) là thời gian Pod mới phải sống khỏe trước khi tính 'available'.",
  "srcDay": 21,
  "topicDay": 21,
  "topic": "Rolling update maxUnavailable"
 },
 {
  "id": "G68",
  "day": 21,
  "dom4": "Application Delivery",
  "dom": "Rollout",
  "src": "hermes-gen",
  "q": "You deployed a bad version and want to return to the previous one. Which command?",
  "opts": [
   "kubectl rollout undo deployment/<name>",
   "kubectl apply --rollback",
   "kubectl delete deployment and recreate",
   "kubectl scale deployment --rollback"
  ],
  "ans": "A",
  "expl": "rollout undo re-applies the previous ReplicaSet kept by the Deployment's revisionHistoryLimit.",
  "vi": "Deployment giữ lịch sử các ReplicaSet cũ (mặc định 10 bản qua revisionHistoryLimit) → 'kubectl rollout undo deployment/web' quay về bản trước tức thì, hoặc --to-revision=2 chọn bản cụ thể. Xem lịch sử: 'kubectl rollout history'.\n• Không có flag --rollback trong apply/scale; C là tự phá rồi tự dựng lại — downtime không cần thiết.",
  "srcDay": 21,
  "topicDay": 21,
  "topic": "kubectl rollout undo"
 },
 {
  "id": "G69",
  "day": 18,
  "dom4": "Application Delivery",
  "dom": "GitOps",
  "src": "hermes-gen",
  "q": "Which statement BEST describes GitOps?",
  "opts": [
   "Developers push code directly to production nodes",
   "Git is the single source of truth; an in-cluster controller continuously reconciles the cluster to the declarative config in Git",
   "A CI pipeline runs kubectl apply after each commit",
   "Cluster state is backed up to Git nightly"
  ],
  "ans": "B",
  "expl": "GitOps = declarative desired state in Git + automated pull-based reconciliation (Argo CD, Flux) + continuous drift correction.",
  "vi": "GitOps đủ 3 tầng: (1) Git là NGUỒN SỰ THẬT duy nhất (declarative YAML); (2) controller NGỒI TRONG cluster (ArgoCD/Flux) tự PULL config từ Git và đưa cluster về đúng như Git; (3) ai sửa tay ngoài Git → bị phát hiện và hoàn nguyên (drift detection).\n• C là 'push-based CI' — vẫn declarative nhưng lệnh chạy từ NGOÀI, mất tính tự hoàn nguyên, đề gọi là CI-driven deployment chứ không phải GitOps đúng nghĩa.\nKeyword đi thi: 'single source of truth' + 'pull' → GitOps.",
  "srcDay": 18,
  "topicDay": 18,
  "topic": "Định nghĩa GitOps"
 },
 {
  "id": "G70",
  "day": 19,
  "dom4": "Application Delivery",
  "dom": "GitOps",
  "src": "hermes-gen",
  "q": "Pull-based deployment (GitOps) has which key advantage over push-based CI deployment?",
  "opts": [
   "It removes the need for CI tests",
   "Cluster credentials do not need to be shared with an external CI system, and drift is continuously detected and corrected",
   "It deploys faster by skipping validation",
   "It works without a Git repository"
  ],
  "ans": "B",
  "expl": "With pull, the in-cluster operator reads Git itself — no external system holds cluster keys, and any manual drift is reverted.",
  "vi": "Push (CI chạy kubectl apply): hệ ngoài (Jenkins/GitHub Actions) phải GIỮ credential cluster → mặt tấn công, và chỉ chạy khi pipeline chạy — giữa 2 lần chạy, ai sửa tay cluster không ai biết. Pull (ArgoCD trong cluster tự kéo): credential không ra khỏi cluster, controller SOÁT LIÊN TỤC, lệch Git là hoàn nguyên.\n• A/C/D đều sai bản chất.",
  "srcDay": 19,
  "topicDay": 19,
  "topic": "Pull vs Push deployment"
 },
 {
  "id": "G71",
  "day": 21,
  "dom4": "Application Delivery",
  "dom": "Deployment strategies",
  "src": "hermes-gen",
  "q": "Which deployment strategy sends a small percentage of live traffic to the new version first and gradually increases it?",
  "opts": [
   "Blue-green",
   "Canary",
   "Recreate",
   "Rolling update"
  ],
  "ans": "B",
  "expl": "Canary: new version receives a small traffic slice; metrics watch it, traffic shifts gradually, rollback is instant.",
  "vi": "Canary = 'thả chim thăm dò': 5% traffic sang bản mới, theo dõi error rate/latency — ổn thì tăng dần 25%→50%→100%, có dấu hiệu xấu rút ngay về bản cũ. Tên gọi từ 'chim canary trong hầm mỏ' — phát hiện nguy hiểm trước con người.\n• Blue-green (A): 2 môi trường FULL song song, chuyển TOÀN BỘ một lúc bằng công tắc; Rolling (D): thay Pod từng đợt trong CÙNG Service; Recreate (C): giết hết cũ rồi dựng mới (downtime).",
  "srcDay": 21,
  "topicDay": 21,
  "topic": "Canary deployment"
 },
 {
  "id": "G72",
  "day": 21,
  "dom4": "Application Delivery",
  "dom": "Deployment strategies",
  "src": "hermes-gen",
  "q": "Which pattern keeps two complete production environments and switches ALL traffic at once, allowing instant rollback?",
  "opts": [
   "Canary",
   "Rolling update",
   "Blue-green",
   "A/B testing via Ingress"
  ],
  "ans": "C",
  "expl": "Blue-green runs old (blue) and new (green) simultaneously; a router flips 100% of traffic, and flipping back is instant.",
  "vi": "Blue-green = '2 sân khấu': Blue (đang chạy) + Green (bản mới đầy đủ dựng sẵn) — chuyển traffic TOÀN BỘ bằng 1 công tắc (Service selector/ingress weight). Lỗi → gạt ngược về Blue trong tích tắc. Giá phải trả: gấp đôi tài nguyên trong lúc song song (khác canary chỉ 5% bản mới).\n• A/B testing (D) là chia traffic theo NHÓM user để so sánh hiệu quả 2 biến thể tính năng, không phải chiến lược release an toàn.",
  "srcDay": 21,
  "topicDay": 21,
  "topic": "Blue/Green deployment"
 },
 {
  "id": "G73",
  "day": 24,
  "dom4": "Cloud Native Architecture",
  "dom": "Observability",
  "src": "hermes-gen",
  "q": "Which telemetry type answers 'which service in the chain made this specific request slow'?",
  "opts": [
   "Logs",
   "Metrics",
   "Traces",
   "Audit events"
  ],
  "ans": "C",
  "expl": "A trace follows ONE request through every service; slow spans pinpoint the culprit.",
  "vi": "Trace = 'hành trình của 1 request': mỗi bước qua service là 1 span (payment 20ms → inventory 800ms → shipping 30ms) — nhìn cái biết ngay thằng inventory chậm. Đo bằng distributed tracing (Jaeger/Zipkin, chuẩn OpenTelemetry).\n• Metrics (B) là số LIÊN TỤC theo thời gian (QPS, p99) — biết 'cả hệ thống chậm lúc 15h' nhưng không biết request NÀO kẹt ở đâu; Logs (A) là sự kiện rời rạc. 3 cột: logs = chuyện gì đã xảy ra, metrics = xu hướng, traces = hành trình.",
  "srcDay": 24,
  "topicDay": 24,
  "topic": "Traces (3 pillars)"
 },
 {
  "id": "G74",
  "day": 24,
  "dom4": "Cloud Native Architecture",
  "dom": "Observability",
  "src": "hermes-gen",
  "q": "Which metric type should you use for request latency percentiles (p95, p99)?",
  "opts": [
   "Gauge",
   "Counter",
   "Histogram",
   "Info metric"
  ],
  "ans": "C",
  "expl": "Histograms bucket observations (e.g. latency per request) and expose quantiles/percentile estimation.",
  "vi": "Histogram = 'xếp thùng theo độ trễ': mỗi request rơi vào bucket (10-50ms, 50-100ms...) → tính được p95/p99 '99% request nhanh hơn bao nhiêu ms' — đúng thứ cần cho SLO latency. Counter (B) chỉ tăng 1 con số tổng (total requests) — không tách phân phối; Gauge (A) 1 giá trị lên xuống tại thời điểm.\nBộ 3 nhận diện: đồng hồ xăng (Gauge) - đồng hồ km (Counter) - thùng phân loại (Histogram).",
  "srcDay": 24,
  "topicDay": 24,
  "topic": "Histogram metric"
 },
 {
  "id": "G75",
  "day": 24,
  "dom4": "Cloud Native Architecture",
  "dom": "Observability",
  "src": "hermes-gen",
  "q": "In Prometheus, what does the 'up == 0' metric value mean?",
  "opts": [
   "No alerts are firing",
   "The target failed its most recent scrape",
   "The Prometheus server is down",
   "The metric exceeded its threshold"
  ],
  "ans": "B",
  "expl": "up is per-target: 1 = last scrape succeeded, 0 = the target could not be scraped (dead/wrong path).",
  "vi": "up là metric Prometheus TỰ SINH cho từng target: 1 = vừa scrape OK, 0 = target không trả lời được (chết, sai đường dẫn /metrics, firewall). Cảnh báo 'up == 0' trong 5 phút = service có vấn đề — alert kinh điển đầu tiên mọi hệ thống đặt.\n• C: Prometheus chết thì chẳng còn metric nào cả; A/D không liên quan ý nghĩa của up.",
  "srcDay": 24,
  "topicDay": 24,
  "topic": "Prometheus metric up"
 },
 {
  "id": "G76",
  "day": 24,
  "dom4": "Cloud Native Architecture",
  "dom": "Observability",
  "src": "hermes-gen",
  "q": "What does OpenTelemetry standardize?",
  "opts": [
   "Only the Prometheus query language",
   "Vendor-neutral generation and export of traces, metrics, and logs (APIs, SDKs, OTLP protocol)",
   "Container image formats",
   "Kubernetes RBAC"
  ],
  "ans": "B",
  "expl": "OpenTelemetry (CNCF) is the vendor-neutral standard for instrumenting apps and shipping all three telemetry types via OTLP to any backend.",
  "vi": "OpenTelemetry = 'tiếng chung của telemetry': chuẩn hóa CÁCH sinh (API/SDK cho app) và CÁCH gửi (giao thức OTLP) traces + metrics + logs. App instrumentation 1 lần → đổi backend (Jaeger, Prometheus, ELK...) không phải sửa app. Đó là lí do 'vendor-neutral instrumentation standard' là keyword của nó.\n• A: PromQL là của Prometheus; C: OCI lo image; D: RBAC của K8s.",
  "srcDay": 24,
  "topicDay": 24,
  "topic": "OpenTelemetry"
 },
 {
  "id": "G77",
  "day": 24,
  "dom4": "Cloud Native Architecture",
  "dom": "Observability",
  "src": "hermes-gen",
  "q": "An on-call team receives many duplicate Prometheus alert notifications for the same incident. Which component handles deduplication, grouping and silencing?",
  "opts": [
   "Prometheus server",
   "Alertmanager",
   "Grafana",
   "Pushgateway"
  ],
  "ans": "B",
  "expl": "Alertmanager handles the 'last mile' of alerts: dedup, group, silence, route (email/Slack/on-call).",
  "vi": "Alertmanager = 'tổng đài viên của cảnh báo': Prometheus chỉ ĐÁNH GIÁ alerting rule và BẮN alert (firing) rồi giao hết cho Alertmanager, nó lo nghiệp vụ người: gộp trùng (dedup), bó theo nhóm (grouping), im lặng khi bảo trì (silence), chuyển đúng kênh/người (routing).\n• Grafana (C) chỉ VẼ; Pushgateway (D) là chỗ job ngắn push metric tạm.",
  "srcDay": 24,
  "topicDay": 24,
  "topic": "Alertmanager"
 },
 {
  "id": "G78",
  "day": 23,
  "dom4": "Cloud Native Architecture",
  "dom": "Cloud Native",
  "src": "hermes-gen",
  "q": "Which sequence best describes the recommended cloud-native adoption path (CNCF trail map)?",
  "opts": [
   "Observability first, then containers, then CI/CD",
   "Containerize the app, add CI/CD, then orchestrate with Kubernetes, then observability and delivery best practices",
   "Start with Kubernetes, keep monolith, skip CI/CD",
   "Move to serverless immediately"
  ],
  "ans": "B",
  "expl": "The CNCF trail map ladder: containers -> CI/CD -> orchestration -> then observability, service mesh, delivery patterns.",
  "vi": "Trail map CNCF = 'nấc thang chuyển đổi': (1) đóng gói app vào CONTAINER, (2) dựng CI/CD giao hàng tự động, (3) ORCHESTRATE bằng K8s, (4) tiếp observability, service mesh, GitOps... Đi đúng thứ tự: chưa container hóa mà nhảy vào K8s là tự làm khó.\n• A/D đảo bậc thang; C giữ monolith + skip CI/CD đi ngược tinh thần cloud native.",
  "srcDay": 23,
  "topicDay": 23,
  "topic": "CNCF Trail Map"
 },
 {
  "id": "G79",
  "day": 25,
  "dom4": "Cloud Native Architecture",
  "dom": "Cloud Native",
  "src": "hermes-gen",
  "q": "An organization reports per-team cloud costs without actually charging them. What is this practice called?",
  "opts": [
   "Chargeback",
   "Showback",
   "Right-sizing",
   "FinOps audit"
  ],
  "ans": "B",
  "expl": "Showback = show the bill per team/app (accountability); chargeback = actually bill internal teams.",
  "vi": "Cặp từ đề hay tráo: SHOWback = 'CHO XEM' hóa đơn từng team (tạo ý thức, không thu tiền); CHARGEback = 'THẬT SỰ THU' phí nội bộ (có quy trình thanh toán nội bộ). Điều kiện tiên quyết cả 2: label/namespace nhất quán để quy chi phí đúng chủ.\n• Right-sizing (C) là chỉnh requests theo usage thật để bớt lãng phí — hành động kỹ thuật, không phải báo cáo.",
  "srcDay": 23,
  "topicDay": 0,
  "topic": "FinOps showback",
  "outside": true
 },
 {
  "id": "G80",
  "day": 24,
  "dom4": "Cloud Native Architecture",
  "dom": "Cloud Native",
  "src": "hermes-gen",
  "q": "A team sets an internal target of 99.9% availability (no customer contract or penalty), measured by the ratio of successful requests. Which terms map to 'the target' and 'the measurement'?",
  "opts": [
   "SLA / SLI",
   "SLO / SLI",
   "SLI / SLO",
   "SLA / SLO"
  ],
  "ans": "B",
  "expl": "SLO = the objective (internal target, e.g. 99.9%); SLI = the measured indicator (actual successful-request ratio).",
  "vi": "Bộ 3 S: SLI = THƯỚC (chỉ số đo được, vd tỉ lệ request 2xx, p99 latency); SLO = MỤC TIÊU nội bộ dựa trên SLI ('SLI phải >= 99.9% trong 30 ngày'); SLA = HỢP ĐỒNG với khách kèm PHẠT nếu lỗi (vi phạm SLA). Mẹo: I đo, O hứa, A dán giấy phạt. Nếu đề nhắc 'penalty/contract' → SLA; 'target' → SLO.",
  "srcDay": 23,
  "topicDay": 24,
  "topic": "SLI và SLO"
 }
];
