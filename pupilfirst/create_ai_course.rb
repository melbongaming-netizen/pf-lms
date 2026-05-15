ActiveRecord::Base.transaction do
  school = School.first || School.create!(name: 'Default School')
  
  course = Course.create!(
    name: 'Introduction to AI',
    description: 'A comprehensive introductory course on Artificial Intelligence, covering its history, fundamental concepts, and practical applications in machine learning.',
    school: school,
    progression_limit: 0
  )

  # Level 1
  level1 = Level.create!(
    course: course,
    name: 'AI Fundamentals',
    number: 1
  )

  # Module 1
  module1 = TargetGroup.create!(
    level: level1,
    name: 'Getting Started with AI',
    description: '',
    sort_index: 0
  )

  # Lesson 1
  target1 = Target.create!(
    target_group: module1,
    title: 'What is AI?',
    target_action_type: 'Todo',
    sort_index: 0,
    visibility: 'live'
  )
  tv1 = TargetVersion.create!(target: target1)
  ContentBlock.create!(
    block_type: 'markdown',
    content: { 'markdown' => <<~MD
      # What is AI?
      
      Artificial Intelligence (AI) refers to the simulation of human intelligence in machines that are programmed to think like humans and mimic their actions. The term may also be applied to any machine that exhibits traits associated with a human mind such as learning and problem-solving.
      
      ## Key Concepts
      
      - **Narrow AI:** AI that is trained to perform specific tasks. Examples include voice assistants, recommendation systems, and image recognition software.
      - **General AI:** Theoretical AI that possesses human-like cognitive abilities and can solve any intellectual task that a human can.
      - **Super AI:** A future state where AI surpasses human intelligence across all domains.
      
      ## Why is AI Important?
      
      AI has the potential to transform every industry by automating routine tasks, providing deep insights from massive datasets, and enabling new technologies such as autonomous vehicles and personalized medicine.
    MD
    },
    sort_index: 0,
    target_version: tv1
  )

  # Lesson 2
  target2 = Target.create!(
    target_group: module1,
    title: 'History of AI',
    target_action_type: 'Todo',
    sort_index: 1,
    visibility: 'live'
  )
  tv2 = TargetVersion.create!(target: target2)
  ContentBlock.create!(
    block_type: 'markdown',
    content: { 'markdown' => <<~MD
      # The History of AI
      
      The concept of artificial beings with human-like intelligence dates back to ancient mythology, but modern AI was formally founded as an academic discipline in 1956.
      
      ## The Dartmouth Conference (1956)
      
      The term "Artificial Intelligence" was coined at the Dartmouth conference, which is considered the birth of the AI field. Early pioneers like John McCarthy, Marvin Minsky, and Claude Shannon laid the groundwork for future research.
      
      ## The AI Winters
      
      Throughout the decades, AI research has experienced periods of high expectations and funding, followed by "AI winters" where funding and interest dwindled due to unmet promises.
      
      - **First AI Winter (1974-1980):** Caused by limited computational power and the realization that many problems were harder than initially thought.
      - **Second AI Winter (1987-1993):** Triggered by the collapse of the Lisp machine market and the failure of expert systems to scale.
      
      ## The Modern Renaissance
      
      The resurgence of AI in the 21st century was fueled by:
      
      1. Massive increases in computing power (GPUs)
      2. The availability of big data
      3. Breakthroughs in neural networks and deep learning architectures
    MD
    },
    sort_index: 0,
    target_version: tv2
  )

  # Level 2
  level2 = Level.create!(
    course: course,
    name: 'AI Applications',
    number: 2
  )

  # Module 2
  module2 = TargetGroup.create!(
    level: level2,
    name: 'Machine Learning & Beyond',
    description: '',
    sort_index: 0
  )

  # Lesson 3
  target3 = Target.create!(
    target_group: module2,
    title: 'Introduction to Machine Learning',
    target_action_type: 'Todo',
    sort_index: 0,
    visibility: 'live'
  )
  tv3 = TargetVersion.create!(target: target3)
  ContentBlock.create!(
    block_type: 'markdown',
    content: { 'markdown' => <<~MD
      # Introduction to Machine Learning
      
      Machine Learning (ML) is a subset of AI that focuses on building systems that learn from data, identifying patterns, and making decisions with minimal human intervention.
      
      ## Types of Machine Learning
      
      1. **Supervised Learning:** The algorithm is trained on a labeled dataset. It learns to map inputs to outputs (e.g., predicting house prices based on features).
      2. **Unsupervised Learning:** The algorithm is given unlabeled data and must find patterns or structures within it (e.g., clustering customers into segments).
      3. **Reinforcement Learning:** The algorithm learns by interacting with an environment, receiving rewards or penalties for actions, and trying to maximize the cumulative reward (e.g., teaching a robot to walk).
      
      ## Deep Learning
      
      A specialized subset of ML based on artificial neural networks with multiple layers (hence "deep"). Deep learning has driven many recent breakthroughs in AI, such as natural language processing and computer vision.
    MD
    },
    sort_index: 0,
    target_version: tv3
  )

  puts "Course '#{course.name}' created successfully with ID #{course.id}!"
end
