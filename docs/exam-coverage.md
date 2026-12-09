# SAP-C03 coverage

The 683-lesson path was compared with the December 9, 2026 AWS guide. The skill table identifies required lessons that teach the source material. The service table identifies a required design decision where each named service or feature is a correct answer with an explanation. The guide describes its service list as non-exhaustive. These mappings track the published scope and do not predict a score.

## Numbered skills

| Skill | Required field lessons |
| --- | --- |
| [Domain 1](https://docs.aws.amazon.com/aws-certification/latest/solutions-architect-professional-03/solutions-architect-professional-03-domain1.html) | |
| 1.1.1 | 8. Choose the delivery contract first · 9. Replayable stream with idempotent consumers |
| 1.1.2 | 14. Externalize state from request handlers |
| 1.1.3 | 19. Replayable streaming pipeline |
| 1.1.4 | 27. Durable workflow owner |
| 1.1.5 | 31. Classic cross-account send · 32. Classic filtering and fan-out |
| 1.1.6 | 35. Orchestrator vs capacity |
| 1.1.7 | 40. Service network choice across VPCs |
| 1.1.8 | 44. Digest releases and safe cleanup |
| 1.1.9 | 64. Lambda and queue scaling choices |
| 1.1.10 | 69. Protocol and contract selection |
| 1.1.11 | 74. Edge logic selection |
| 1.1.12 | 77. Keep WebSocket state external |
| 1.1.13 | 79. Scope every tenant read · 80. Separate tenant keys from authorization |
| 1.2.1 | 85. Scope access at the application boundary · 86. Cross-Region policy alignment |
| 1.2.2 | 89. Constrain tool access |
| 1.2.3 | 92. Inference mode selection |
| 1.2.4 | 105. Parse and Filter Retrieval · 106. Managed Versus Customer-Controlled Knowledge Base |
| 1.3.1 | 114. Survive a physical site outage · 115. Diversify paths and validate both performance and security |
| 1.3.2 | 119. Copy job versus file protocol |
| 1.3.3 | 124. Wrap at boundary |
| 1.3.4 | 131. Forward DNS in the right direction |
| 1.3.5 | 134. Place infrastructure where the constraint lives |
| 1.4.1 | 143. Direct vs transitive private connectivity |
| 1.4.2 | 149. Allocate address space for growth |
| 1.4.3 | 156. Choose the right control layer for HTTP and packet filtering · 157. Place each control where it can enforce policy |
| 1.4.4 | 163. IPv6 Separate Forwarding Path |
| 1.4.5 | 166. Choose DNS routing or static entry |
| 1.5.1 | 172. Open data table contract on S3 |
| 1.5.2 | 176. Kafka to MSK or Redshift |
| 1.5.3 | 181. Choose storage by access semantics · 182. Access Pattern First |
| 1.5.4 | 189. Choose the right HA tier · 190. Pick the right global failover pattern |
| 1.5.5 | 194. Storage interface and workload fit |
| 1.5.6 | 199. Cache choice and safe key design |
| 1.5.7 | 203. Governed sharing vs controlled collaboration |
| [Domain 2](https://docs.aws.amazon.com/aws-certification/latest/solutions-architect-professional-03/solutions-architect-professional-03-domain2.html) | |
| 2.1.1 | 208. Workforce federation roles · 209. OIDC trust controls |
| 2.1.2 | 215. Separate user and pod identities |
| 2.1.3 | 220. Cross-account delegated access controls · 221. ABAC tag protection |
| 2.1.4 | 234. Build the data perimeter · 235. Verify private app access |
| 2.1.5 | 239. External Workload Sessions |
| 2.2.1 | 251. Rotate key material and control its use · 252. Rotate KMS Key Material Safely |
| 2.2.2 | 255. Map required TLS hops · 256. Enforce TLS 1.3 and backend identity |
| 2.2.3 | 261. Dedicated HSM boundary |
| 2.2.4 | 265. Separate signing from key establishment |
| 2.3.1 | 269. Landing zone account governance |
| 2.3.2 | 273. Centralize API and compliance evidence · 274. Bedrock evidence and logging destinations |
| 2.3.3 | 279. Transit Gateway sharing and control |
| 2.3.4 | 285. Set permissions ceilings |
| 2.3.5 | 288. Continuous drift detection |
| 2.3.6 | 291. Patch plan by asset type |
| 2.4.1 | 294. Data controls by objective |
| 2.4.2 | 297. Scope and recovery boundary |
| 2.4.3 | 301. Reconstruct Regulated Activity in AWS · 302. Reconstruct an approval decision |
| 2.4.4 | 307. Place data and constrain transfer paths |
| 2.4.5 | 311. Own-Control Evidence Collection |
| 2.4.6 | 314. Threat model and validation |
| 2.5.1 | 320. Bedrock content control points |
| 2.5.2 | 324. Separate identity and authority |
| 2.5.3 | 327. Human approval gate |
| [Domain 3](https://docs.aws.amazon.com/aws-certification/latest/solutions-architect-professional-03/solutions-architect-professional-03-domain3.html) | |
| 3.1.1 | 334. Baseline and serve the tail · 335. Commit on the durable floor · 336. Capacity versus billing coverage |
| 3.1.2 | 342. Standard vs Express choice · 344. Lambda Benchmarking Decisions · 345. Benchmark Lambda and Graviton on completed work |
| 3.1.3 | 349. Validate scaling candidates · 350. Protect baseline and overflow |
| 3.1.4 | 354. Choose the right Bedrock tier · 356. SageMaker hosting mode choice · 358. Bedrock prompt caching decisions · 359. Price repeated prompt prefixes |
| 3.2.1 | 377. Separate cache and origin roles · 378. Shield and failover decisions |
| 3.2.2 | 383. Count every billed boundary · 384. Preserve useful cross-AZ paths |
| 3.2.3 | 387. Scope and cost planning for replication · 392. Price global writes · 393. DynamoDB replica cost vs backup tradeoff |
| 3.2.4 | 396. Routed connectivity or private service access · 397. Centralized inspection cost tradeoff |
| 3.2.5 | 402. Keep the index local · 403. Route inference while keeping the surrounding stack in place |
| 3.3.1 | 407. Define billing keys first · 408. Activate and measure cost tags |
| 3.3.2 | 412. Choose the billing view for interactive analysis · 413. Use amortized effective cost |
| 3.3.3 | 417. Normalize tag values and enforce keys · 418. Detect tag drift |
| 3.3.4 | 422. Shared spend split · 423. Split parent cost safely · 425. Shared inference cost attribution |
| 3.3.5 | 428. Set an alert for the right question · 429. Contain spend at the right layer |
| 3.4.1 | 434. Tiering and recovery choices · 436. EFS cold-file tiering decisions |
| 3.4.2 | 439. Separate storage and performance sizing · 440. Provision only needed extras on gp3 |
| 3.4.3 | 445. Database Cost Commit Choices · 446. Calculate an Aurora pricing change · 449. Choose DynamoDB capacity mode |
| 3.4.4 | 453. Backup retention and copies · 454. Archive choice versus frequency |
| 3.4.5 | 458. Control telemetry cost upstream · 459. Retention and archive tiers |
| [Domain 4](https://docs.aws.amazon.com/aws-certification/latest/solutions-architect-professional-03/solutions-architect-professional-03-domain4.html) | |
| 4.1.1 | 463. Find a migration wave boundary · 464. Map workloads before waves |
| 4.1.2 | 468. Rehearse a server rehost · 469. AWS MGN Production Cutover and Rollback |
| 4.1.3 | 489. Keep changes during database migration · 490. Cutover and Replication Planning for Database Migration · 496. DataSync file migration sequencing |
| 4.1.4 | 500. Replatform with minimal compatibility changes · 501. Lambda fit for bounded handlers |
| 4.1.5 | 505. Incremental Route Strangler · 506. Event-Driven Serverless with Retries |
| 4.1.6 | 509. Inventory-first modernization · 510. Behavioral parity validation |
| 4.2.1 | 515. Recovery Objective Choice · 516. Recovery Architecture Selection |
| 4.2.2 | 520. Rehearse replicated server recovery · 521. Continuous replication cutover and failback |
| 4.2.3 | 525. Executable recovery planning |
| 4.2.4 | 540. Switch the writer safely · 541. Regional Failover and Write Promotion |
| 4.2.5 | 544. Time recovery at the user boundary · 545. Measure Recovery and Verify Return Path |
| 4.2.6 | 548. Recover the whole container workload · 549. Active-active recovery inputs |
| 4.3.1 | 554. Centralize backup policy · 555. Separate recovery permissions |
| 4.3.2 | 558. Customer-visible failover timing |
| 4.3.3 | 562. Zone health and failover · 563. Queue retry protection |
| 4.3.4 | 568. S3 Object Lock retention choice · 569. Recovery-point lock and restore readiness |
| 4.3.5 | 573. Set a fault experiment’s boundary · 574. Interpret the fault experiment |
| [Domain 5](https://docs.aws.amazon.com/aws-certification/latest/solutions-architect-professional-03/solutions-architect-professional-03-domain5.html) | |
| 5.1.1 | 579. Synthesize and review changes |
| 5.1.2 | 585. Intercept a noncompliant deployment · 586. Lesson: Reconcile templates before deployment and after drift |
| 5.1.3 | 591. Keep credentials out of templates |
| 5.1.4 | 596. StackSet rollout controls |
| 5.2.1 | 600. Promote one tested revision |
| 5.2.2 | 604. Scan and Sign Release Gate |
| 5.2.3 | 608. Delegate least-privilege deployment |
| 5.2.4 | 614. Versioned AI evaluation baseline |
| 5.2.5 | 631. Traffic risk control choices |
| 5.3.1 | 637. Telemetry correlation basics |
| 5.3.2 | 641. Find the hidden container |
| 5.3.3 | 644. Cross-account log streaming to cheap archive |
| 5.3.4 | 648. Metric alarm handling |
| 5.3.5 | 651. Inference monitoring and agent behavior |
| 5.3.6 | 654. Scripted vs real-user monitoring |
| 5.3.7 | 658. SLO burn-rate alarm |
| 5.4.1 | 662. Plan peak and failover headroom |
| 5.4.2 | 665. Failure spread controls |
| 5.4.3 | 668. Demand-Signal Scaling Choices |
| 5.4.4 | 672. Match health signal to failure |
| 5.4.5 | 677. Incident Checklist Automation |

## In-scope services and features

The 105 entries follow the [AWS service list](https://docs.aws.amazon.com/aws-certification/latest/solutions-architect-professional-03/sap-03-in-scope-services.html).

| Service or feature | Required decision |
| --- | --- |
| Amazon AppFlow | 178. Import SaaS data or react to events? |
| Amazon Athena | 20. Query files or manage a Spark job? |
| Amazon EMR | 20. Query files or manage a Spark job? |
| Amazon Kinesis Data Streams | 177. Which stream contract is fixed? |
| Amazon Managed Streaming for Apache Kafka (Amazon MSK) | 177. Which stream contract is fixed? |
| Amazon OpenSearch Service | 183. Search results or management dashboards? |
| Amazon QuickSight | 183. Search results or management dashboards? |
| Amazon Redshift | 204. Share a result or build a warehouse? |
| AWS Clean Rooms | 204. Share a result or build a warehouse? |
| AWS Glue | 173. Catalog or govern the lake? |
| AWS Lake Formation | 173. Catalog or govern the lake? |
| Amazon EventBridge | 178. Import SaaS data or react to events? |
| Amazon MQ | 125. Preserve a protocol or a workflow? |
| Amazon SNS | 10. Fan out, then buffer |
| Amazon SQS | 10. Fan out, then buffer |
| AWS Step Functions | 125. Preserve a protocol or a workflow? |
| AWS Budgets | 430. Forecast overspend or investigate it? |
| AWS Cost and Usage Report | 414. Allocate charges from billing records |
| AWS Cost Categories | 414. Allocate charges from billing records |
| AWS Cost Explorer | 430. Forecast overspend or investigate it? |
| Reserved Instances | 337. Buy the right commitment |
| Savings Plans | 337. Buy the right commitment |
| Amazon EC2 | 36. Who operates the host? |
| AWS Application Auto Scaling | 65. Store keyed state or scale throughput? |
| AWS Elastic Beanstalk | 502. Replatform a web application |
| AWS Fargate | 36. Who operates the host? |
| AWS Lambda | 502. Replatform a web application |
| AWS Local Zones | 135. Put compute close to the workload |
| AWS Outposts | 135. Put compute close to the workload |
| Amazon ECR | 605. Store an image or inspect its risk? |
| Amazon ECS | 37. Choose the container control plane |
| Amazon EKS | 37. Choose the container control plane |
| Amazon Aurora | 191. Select the relational engine |
| Amazon DocumentDB | 184. Document queries or wide-column access? |
| Amazon DynamoDB | 65. Store keyed state or scale throughput? |
| Amazon ElastiCache | 200. Disposable cache or primary memory database? |
| Amazon Keyspaces | 184. Document queries or wide-column access? |
| Amazon MemoryDB | 200. Disposable cache or primary memory database? |
| Amazon Neptune | 185. Follow relationships or measure time? |
| Amazon RDS | 191. Select the relational engine |
| Amazon Timestream | 185. Follow relationships or measure time? |
| AWS CDK | 580. Write constructs, then inspect resource changes |
| AWS CloudFormation | 580. Write constructs, then inspect resource changes |
| AWS CodeBuild | 601. Store source or run builds? |
| AWS CodeCommit | 601. Store source or run builds? |
| AWS CodeDeploy | 632. Coordinate stages or shift traffic? |
| AWS CodePipeline | 632. Coordinate stages or shift traffic? |
| AWS Distro for OpenTelemetry | 638. Instrument a request across services |
| AWS X-Ray | 638. Instrument a request across services |
| Amazon Bedrock | 93. Managed foundation model or custom endpoint? |
| Amazon SageMaker AI | 93. Managed foundation model or custom endpoint? |
| Amazon CloudWatch | 275. Diagnose an error or audit a change? |
| AWS CloudTrail | 275. Diagnose an error or audit a change? |
| AWS Compute Optimizer | 351. Rightsize or request more quota? |
| AWS Config | 587. Detect configuration drift and remediate it |
| AWS Control Tower | 270. Build a governed account fleet |
| AWS Organizations | 270. Build a governed account fleet |
| AWS Resilience Hub | 575. Assess a workload, then test a fault |
| AWS Resource Access Manager (AWS RAM) | 280. Share an existing network resource |
| Service Quotas | 351. Rightsize or request more quota? |
| AWS Systems Manager | 587. Detect configuration drift and remediate it |
| AWS Transform MGN (previously known as AWS Application Migration Service) | 470. Move servers or modernize a portfolio? |
| AWS Data Transfer Terminal | 120. Move a large dataset into AWS |
| AWS DMS | 491. Convert database objects or move rows? |
| AWS DataSync | 120. Move a large dataset into AWS |
| AWS SCT | 491. Convert database objects or move rows? |
| AWS Storage Gateway | 121. Mount a file share or accept SFTP? |
| AWS Transfer Family | 121. Mount a file share or accept SFTP? |
| AWS Transform | 470. Move servers or modernize a portfolio? |
| Amazon API Gateway | 41. Expose an API or connect internal services? |
| Amazon CloudFront | 167. Cache content or route new TCP connections? |
| Amazon Route 53 | 70. Resolve the name or distribute its connections? |
| Amazon VPC | 158. Place the network and its inspection points |
| Amazon VPC Lattice | 41. Expose an API or connect internal services? |
| AWS Cloud WAN | 144. Connect a whole network or expose one service? |
| AWS Direct Connect | 116. Dedicated path or encrypted tunnel? |
| AWS Global Accelerator | 167. Cache content or route new TCP connections? |
| AWS Network Firewall | 158. Place the network and its inspection points |
| AWS PrivateLink | 144. Connect a whole network or expose one service? |
| AWS Transit Gateway | 280. Share an existing network resource |
| AWS VPN | 116. Dedicated path or encrypted tunnel? |
| Elastic Load Balancing (ELB) | 70. Resolve the name or distribute its connections? |
| Amazon Cognito | 216. Authenticate a user, then authorize an action |
| Amazon GuardDuty | 276. Find a threat or centralize security data? |
| Amazon Inspector | 605. Store an image or inspect its risk? |
| Amazon Security Lake | 276. Find a threat or centralize security data? |
| Amazon Verified Permissions | 216. Authenticate a user, then authorize an action |
| AWS Certificate Manager (ACM) | 257. Obtain a certificate or administer an HSM? |
| AWS CloudHSM | 257. Obtain a certificate or administer an HSM? |
| AWS Directory Service | 210. Windows directory or AWS permission policy? |
| IAM | 210. Windows directory or AWS permission policy? |
| AWS KMS | 592. Protect a key or rotate a database password? |
| AWS Secrets Manager | 592. Protect a key or rotate a database password? |
| AWS Security Hub | 236. Verify a user’s device or aggregate findings? |
| AWS Shield | 159. Protect a public application at the right layer |
| AWS Verified Access | 236. Verify a user’s device or aggregate findings? |
| AWS WAF | 159. Protect a public application at the right layer |
| Amazon Data Lifecycle Manager | 455. Manage snapshot lifecycle or govern diverse backups? |
| Amazon EBS | 195. Mount the right storage interface |
| Amazon EFS | 195. Mount the right storage interface |
| Amazon FSx | 196. Keep Windows files or immutable objects? |
| Amazon S3 | 196. Keep Windows files or immutable objects? |
| AWS Backup | 455. Manage snapshot lifecycle or govern diverse backups? |
| AWS Elastic Disaster Recovery | 522. Recover replicated servers after an outage |
| AWS Fault Injection Service | 575. Assess a workload, then test a fault |
