course = Course.first

if course.nil?
  puts "No course found!"
  exit
end

puts "Course: #{course.name} (ID: #{course.id})"
puts "Description: #{course.description}"

course.levels.order(:number).each do |level|
  puts "  Level #{level.number}: #{level.name} (ID: #{level.id})"
  
  level.target_groups.order(:sort_index).each do |tg|
    puts "    Target Group: #{tg.name} (ID: #{tg.id})"
    
    tg.targets.order(:sort_index).each do |target|
      puts "      Target: #{target.title} (ID: #{target.id})"
      
      # Target versions / Content Blocks
      current_version = target.current_target_version
      if current_version
        puts "        Version: #{current_version.id}"
        current_version.content_blocks.order(:sort_index).each do |cb|
          puts "          Content Block: #{cb.block_type} (ID: #{cb.id})"
          # puts "            Content: #{cb.content.to_json}"
        end
      else
        puts "        (No target version)"
      end
    end
  end
end
